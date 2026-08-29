import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { assertRateLimit } from "../middleware/rate-limit";
import { db } from "../database";
import * as schema from "../database/schema";
import { getObjectBuffer, putObject, signedGetUrl, storageConfigured } from "../lib/s3";
import { applyWatermark, imageDimensions } from "../lib/watermark";
import { aiConfigured, MODELS } from "../ai/gateway";
import {
  analyzeImage,
  composeBrief,
  enhancePrompt,
  generateImage,
  qualityCheck,
  type ComposedBrief,
  type ImageAnalysis,
} from "../ai/providers";
import { buildEditPrompt, NEGATIVE_PROMPT } from "../ai/prompts";
import { CREDITS_PER_SHOOT, creditsTotal, creditsUsed } from "./credits";

async function requireCredits(userId: string) {
  const [used, total] = await Promise.all([creditsUsed(userId), creditsTotal(userId)]);
  if (total - used < CREDITS_PER_SHOOT) {
    throw new ORPCError("FORBIDDEN", {
      message: "You are out of credits. Each shoot uses 2 credits and every account includes 10.",
    });
  }
}

function requireAI() {
  if (!aiConfigured()) {
    throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "AI Gateway is not configured" });
  }
  if (!storageConfigured()) {
    throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Storage is not configured" });
  }
}

async function ownedAsset(userId: string, assetId: string) {
  const [asset] = await db
    .select()
    .from(schema.assets)
    .where(
      and(
        eq(schema.assets.id, assetId),
        eq(schema.assets.userId, userId),
        isNull(schema.assets.deletedAt),
      ),
    );
  if (!asset) throw new ORPCError("NOT_FOUND", { message: "Image not found" });
  return asset;
}

const settingsSchema = z.object({
  stylePreset: z.string().max(80).default("Clean DSLR Portrait"),
  lens: z.string().max(80).default("50mm natural prime"),
  lighting: z.string().max(80).default("Soft window light"),
  aperture: z.string().max(80).default("f/2.8 professional portrait depth"),
  retouchStrength: z.string().max(40).default("Natural"),
  aspectRatio: z.string().max(40).default("Original"),
  outputSize: z.string().max(20).default("HD"),
});

const packageLinesSchema = z
  .object({
    style: z.string().max(600).nullish(),
    lens: z.string().max(600).nullish(),
    lighting: z.string().max(600).nullish(),
    aperture: z.string().max(600).nullish(),
    retouch: z.string().max(600).nullish(),
  })
  .nullish();

interface RunParams {
  userId: string;
  projectId: string;
  sourceAssetId: string | null;
  userPrompt: string;
  referenceImageId: string | null;
  analysis: ImageAnalysis | null;
  settings: z.infer<typeof settingsSchema>;
  packageLines?: z.infer<typeof packageLinesSchema>;
  fixPrompt?: string | null;
}

async function runPipeline(params: RunParams, batchId: string, genIds: string[]) {
  const { userId, projectId, settings } = params;

  // 1. Load source image if present
  let source: { buffer: Buffer; mimeType: string } | null = null;
  let sourceAsset: typeof schema.assets.$inferSelect | null = null;
  if (params.sourceAssetId) {
    sourceAsset = await ownedAsset(userId, params.sourceAssetId);
    source = {
      buffer: await getObjectBuffer(sourceAsset.storageKey),
      mimeType: sourceAsset.mimeType ?? "image/png",
    };
  }

  // 2. Load style reference if selected
  let reference: { buffer: Buffer; mimeType: string } | null = null;
  let referenceHints: string | null = null;
  if (params.referenceImageId) {
    const [ref] = await db
      .select()
      .from(schema.referenceImages)
      .where(eq(schema.referenceImages.id, params.referenceImageId));
    if (ref && (ref.userId === null || ref.userId === userId)) {
      referenceHints = [
        ref.stylePrompt,
        ref.lensHint ? `Lens feel: ${ref.lensHint}` : "",
        ref.lightingHint ? `Lighting: ${ref.lightingHint}` : "",
        ref.colorGradeHint ? `Color grade: ${ref.colorGradeHint}` : "",
      ]
        .filter(Boolean)
        .join(". ");
      try {
        if (ref.storageKey) {
          reference = { buffer: await getObjectBuffer(ref.storageKey), mimeType: "image/png" };
        } else if (ref.imageUrl) {
          const res = await fetch(ref.imageUrl);
          if (res.ok) {
            reference = {
              buffer: Buffer.from(await res.arrayBuffer()),
              mimeType: res.headers.get("content-type") ?? "image/jpeg",
            };
          }
        }
      } catch {
        reference = null; // reference fetch failure must not block generation
      }
    }
  }

  // 3. Analysis: reuse provided analysis or run vision on the source
  let analysis = params.analysis;
  if (!analysis && source) {
    try {
      analysis = await analyzeImage(source.buffer, source.mimeType);
    } catch {
      analysis = null; // analysis is advisory; generation still runs
    }
  }

  // 4. Compose the technical brief
  const mode: "upload" | "prompt" = source ? "upload" : "prompt";
  let brief: ComposedBrief;
  try {
    brief = await composeBrief({
      userPrompt: params.fixPrompt
        ? `${params.userPrompt}\n\nCritical fix instructions from quality control: ${params.fixPrompt}`
        : params.userPrompt,
      analysis,
      style: settings.stylePreset,
      lens: settings.lens,
      lighting: settings.lighting,
      aperture: settings.aperture,
      retouchStrength: settings.retouchStrength,
      aspectRatio: settings.aspectRatio,
      referenceHints,
      mode,
    });
  } catch {
    throw new Error("Could not build the photo direction. Please retry.");
  }

  // 5. Generate exactly 2 outputs in parallel
  const variationPrompts = [brief.variation_1_prompt, brief.variation_2_prompt];

  const results = await Promise.allSettled(
    variationPrompts.map(async (variationPrompt, i) => {
      const finalPrompt = buildEditPrompt({
        variationPrompt: variationPrompt || brief.shoot_direction,
        style: settings.stylePreset,
        lens: settings.lens,
        aperture: settings.aperture,
        lighting: settings.lighting,
        colorGrade: brief.color_grade || "clean professional color science",
        retouchStrength: settings.retouchStrength,
        aspectRatio: settings.aspectRatio,
        userPrompt: params.userPrompt,
        shootDirection: brief.shoot_direction,
        referenceProvided: Boolean(reference),
        hasSourceImage: Boolean(source),
        packageLines: params.packageLines ?? null,
      });

      const image = await generateImage({
        prompt: finalPrompt,
        sourceImage: source,
        referenceImage: reference,
        aspectRatio: settings.aspectRatio,
        outputSize: settings.outputSize,
      });

      // 6. Watermark + store clean and watermarked assets privately
      const dims = await imageDimensions(image.buffer);
      const { buffer: watermarked } = await applyWatermark(image.buffer);
      const base = `users/${userId}/outputs/${batchId}-v${i + 1}`;

      await putObject(`${base}-clean.png`, image.buffer, "image/png");
      await putObject(`${base}-wm.png`, watermarked, "image/png");

      const [cleanAsset] = await db
        .insert(schema.assets)
        .values({
          userId,
          projectId,
          type: "output",
          storageKey: `${base}-clean.png`,
          width: dims.width,
          height: dims.height,
          mimeType: "image/png",
          size: image.buffer.length,
        })
        .returning();
      const [wmAsset] = await db
        .insert(schema.assets)
        .values({
          userId,
          projectId,
          type: "watermarked_output",
          storageKey: `${base}-wm.png`,
          width: dims.width,
          height: dims.height,
          mimeType: "image/png",
          size: watermarked.length,
        })
        .returning();

      // 7. Quality check
      let quality = null;
      try {
        quality = await qualityCheck({
          original: source,
          output: { buffer: image.buffer, mimeType: "image/png" },
          brief: finalPrompt.slice(0, 4000),
        });
      } catch {
        quality = null;
      }

      const [generation] = await db
        .update(schema.generations)
        .set({
          sourceAssetId: sourceAsset?.id ?? null,
          outputAssetId: cleanAsset!.id,
          watermarkedAssetId: wmAsset!.id,
          analysisJson: analysis ? JSON.stringify(analysis) : null,
          enhancedPrompt: finalPrompt,
          negativePrompt: brief.negative_prompt || NEGATIVE_PROMPT,
          modelProvider: "runable-ai-gateway",
          modelName: MODELS.image,
          status: "completed",
          qualityScore: quality
            ? Math.round(
                (quality.subject_preservation_score +
                  quality.identity_preservation_score +
                  quality.professional_quality_score) /
                  3,
              )
            : null,
          qualityReportJson: quality ? JSON.stringify(quality) : null,
        })
        .where(eq(schema.generations.id, genIds[i]!))
        .returning();

      return generation!;
    }),
  );

  const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value);

  for (let i = 0; i < results.length; i++) {
    const r = results[i]!;
    if (r.status === "rejected") {
      const reason = r.reason as unknown;
      const message =
        reason instanceof Error ? reason.message.slice(0, 500) : "Generation failed";
      await db
        .update(schema.generations)
        .set({ status: "failed", errorMessage: message })
        .where(eq(schema.generations.id, genIds[i]!));
    }
  }

  if (ok.length === 0) return;

  await db
    .update(schema.projects)
    .set({
      updatedAt: new Date(),
      ...(analysis?.subject_type ? { subjectType: analysis.subject_type } : {}),
    })
    .where(eq(schema.projects.id, projectId));

  await db.insert(schema.usageLogs).values({
    userId,
    action: "generate",
    metadataJson: JSON.stringify({ projectId, batchId, outputs: ok.length }),
  });
}

async function launchPipeline(params: RunParams): Promise<{ batchId: string }> {
  const { userId, projectId, settings } = params;
  const batchId = crypto.randomUUID();

  const rows = await db
    .insert(schema.generations)
    .values(
      [1, 2].map((variationIndex) => ({
        userId,
        projectId,
        sourceAssetId: params.sourceAssetId,
        userPrompt: params.userPrompt,
        referenceImageId: params.referenceImageId,
        stylePreset: settings.stylePreset,
        lens: settings.lens,
        lighting: settings.lighting,
        aperture: settings.aperture,
        retouchStrength: settings.retouchStrength,
        aspectRatio: settings.aspectRatio,
        outputSize: settings.outputSize,
        variationIndex,
        batchId,
        status: "running",
      })),
    )
    .returning({ id: schema.generations.id });
  const genIds = rows.map((r) => r.id);

  void runPipeline(params, batchId, genIds).catch(async (error: unknown) => {
    const message =
      error instanceof Error ? error.message.slice(0, 500) : "Generation failed. Please retry.";
    try {
      await db
        .update(schema.generations)
        .set({ status: "failed", errorMessage: message })
        .where(
          and(
            eq(schema.generations.batchId, batchId),
            eq(schema.generations.status, "running"),
          ),
        );
    } catch {
      // best effort: batchStatus staleness guard covers rows stuck in running
    }
  });

  return { batchId };
}

const candidateList = z.array(z.string().max(80)).max(40);

export const ai = {
  enhance: authed
    .input(
      z.object({
        prompt: z.string().trim().min(1).max(2000),
        referenceName: z.string().max(120).nullish(),
        hasSource: z.boolean().default(false),
        candidates: z.object({
          presets: candidateList,
          lenses: candidateList,
          lightings: candidateList,
          apertures: candidateList,
          ratios: candidateList,
          retouches: candidateList,
        }),
      }),
    )
    .handler(async ({ input, context }) => {
      if (!aiConfigured()) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "AI Gateway is not configured" });
      }
      assertRateLimit(context.user.id, "enhance", 15, 10 * 60 * 1000);
      try {
        const result = await enhancePrompt({
          prompt: input.prompt,
          referenceName: input.referenceName ?? null,
          hasSource: input.hasSource,
          candidates: input.candidates,
        });
        await db.insert(schema.usageLogs).values({
          userId: context.user.id,
          action: "enhance",
          metadataJson: JSON.stringify({ length: input.prompt.length }),
        });
        return result;
      } catch {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Prompt enhancement failed. Please retry.",
        });
      }
    }),

  analyze: authed
    .input(z.object({ assetId: z.string() }))
    .handler(async ({ input, context }) => {
      requireAI();
      assertRateLimit(context.user.id, "analyze", 20, 10 * 60 * 1000);
      const asset = await ownedAsset(context.user.id, input.assetId);
      const buffer = await getObjectBuffer(asset.storageKey);
      try {
        const analysis = await analyzeImage(buffer, asset.mimeType ?? "image/png");
        await db.insert(schema.usageLogs).values({
          userId: context.user.id,
          action: "analyze",
          metadataJson: JSON.stringify({ assetId: input.assetId }),
        });
        return analysis;
      } catch {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Image analysis failed. Please retry.",
        });
      }
    }),

  generate: authed
    .input(
      z.object({
        projectId: z.string(),
        sourceAssetId: z.string().nullish(),
        userPrompt: z.string().max(2000).default(""),
        referenceImageId: z.string().nullish(),
        analysisJson: z.string().nullish(),
        settings: settingsSchema,
        packageLines: packageLinesSchema,
      }),
    )
    .handler(async ({ input, context }) => {
      requireAI();
      assertRateLimit(context.user.id, "generate", 8, 10 * 60 * 1000);
      await requireCredits(context.user.id);

      const [project] = await db
        .select()
        .from(schema.projects)
        .where(
          and(
            eq(schema.projects.id, input.projectId),
            eq(schema.projects.userId, context.user.id),
            isNull(schema.projects.deletedAt),
          ),
        );
      if (!project) throw new ORPCError("NOT_FOUND", { message: "Project not found" });
      if (!input.sourceAssetId && !input.userPrompt.trim()) {
        throw new ORPCError("BAD_REQUEST", { message: "Upload an image or write a prompt" });
      }

      if (input.sourceAssetId) await ownedAsset(context.user.id, input.sourceAssetId);

      let analysis: ImageAnalysis | null = null;
      if (input.analysisJson) {
        try {
          analysis = JSON.parse(input.analysisJson) as ImageAnalysis;
        } catch {
          analysis = null;
        }
      }

      return launchPipeline({
        userId: context.user.id,
        projectId: input.projectId,
        sourceAssetId: input.sourceAssetId ?? null,
        userPrompt: input.userPrompt.trim(),
        referenceImageId: input.referenceImageId ?? null,
        analysis,
        settings: input.settings,
        packageLines: input.packageLines ?? null,
      });
    }),

  redo: authed
    .input(
      z.object({
        generationId: z.string(),
        fixArtifacts: z.boolean().default(false),
        changes: z.string().trim().max(600).nullish(),
      }),
    )
    .handler(async ({ input, context }) => {
      requireAI();
      assertRateLimit(context.user.id, "generate", 8, 10 * 60 * 1000);
      const [gen] = await db
        .select()
        .from(schema.generations)
        .where(
          and(
            eq(schema.generations.id, input.generationId),
            eq(schema.generations.userId, context.user.id),
          ),
        );
      if (!gen) throw new ORPCError("NOT_FOUND", { message: "Generation not found" });

      let fixPrompt: string | null = null;
      if (input.fixArtifacts && gen.qualityReportJson) {
        try {
          fixPrompt = (JSON.parse(gen.qualityReportJson) as { recommended_fix_prompt?: string })
            .recommended_fix_prompt ?? null;
        } catch {
          fixPrompt = null;
        }
      }

      const changes = input.changes?.trim() ? input.changes.trim() : null;
      const redoPrompt = changes
        ? [gen.userPrompt ?? "", `Requested changes for this redo: ${changes}`]
            .filter(Boolean)
            .join("\n\n")
        : (gen.userPrompt ?? "");

      return launchPipeline({
        userId: context.user.id,
        projectId: gen.projectId,
        sourceAssetId: gen.sourceAssetId,
        userPrompt: redoPrompt,
        referenceImageId: gen.referenceImageId,
        analysis: gen.analysisJson ? (JSON.parse(gen.analysisJson) as ImageAnalysis) : null,
        settings: {
          stylePreset: gen.stylePreset ?? "Clean DSLR Portrait",
          lens: gen.lens ?? "50mm natural prime",
          lighting: gen.lighting ?? "Soft window light",
          aperture: gen.aperture ?? "f/2.8 professional portrait depth",
          retouchStrength: gen.retouchStrength ?? "Natural",
          aspectRatio: gen.aspectRatio ?? "Original",
          outputSize: gen.outputSize ?? "HD",
        },
        fixPrompt,
      });
    }),

  batchStatus: authed
    .input(z.object({ batchId: z.string() }))
    .handler(async ({ input, context }) => {
      const rows = await db
        .select()
        .from(schema.generations)
        .where(
          and(
            eq(schema.generations.batchId, input.batchId),
            eq(schema.generations.userId, context.user.id),
          ),
        );
      if (rows.length === 0) {
        throw new ORPCError("NOT_FOUND", { message: "Shoot not found" });
      }

      const pending = rows.some((r) => r.status === "queued" || r.status === "running");
      if (pending) {
        const oldest = Math.min(...rows.map((r) => r.createdAt.getTime()));
        if (Date.now() - oldest > 10 * 60 * 1000) {
          return {
            status: "failed" as const,
            generations: [],
            message: "This shoot timed out. Please retry.",
          };
        }
        return { status: "running" as const, generations: [], message: null };
      }

      const completed = rows
        .filter((r) => r.status === "completed")
        .sort((a, b) => a.variationIndex - b.variationIndex);

      if (completed.length === 0) {
        return {
          status: "failed" as const,
          generations: [],
          message:
            rows.find((r) => r.errorMessage)?.errorMessage ?? "Generation failed. Please retry.",
        };
      }

      const generations = await Promise.all(
        completed.map(async (g) => {
          const [wm] = g.watermarkedAssetId
            ? await db
                .select()
                .from(schema.assets)
                .where(eq(schema.assets.id, g.watermarkedAssetId))
            : [null];
          const [src] = g.sourceAssetId
            ? await db.select().from(schema.assets).where(eq(schema.assets.id, g.sourceAssetId))
            : [null];
          return {
            ...g,
            outputUrl: wm ? await signedGetUrl(wm.storageKey) : null,
            sourceUrl: src ? await signedGetUrl(src.storageKey) : null,
          };
        }),
      );

      return { status: "completed" as const, generations, message: null };
    }),

  save: authed
    .input(z.object({ generationId: z.string(), saved: z.boolean() }))
    .handler(async ({ input, context }) => {
      await db
        .update(schema.generations)
        .set({ saved: input.saved })
        .where(
          and(
            eq(schema.generations.id, input.generationId),
            eq(schema.generations.userId, context.user.id),
          ),
        );
      return { ok: true };
    }),
};

/** Alias so the routes file exports its feature name (lint: route-files-export-their-feature). */
export const generate = ai;
