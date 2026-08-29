import { z } from "zod";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { signedGetUrl } from "../lib/s3";

export const library = {
  list: authed
    .input(
      z
        .object({
          search: z.string().max(200).optional(),
          subjectType: z.string().max(40).optional(),
          style: z.string().max(80).optional(),
          savedOnly: z.boolean().optional(),
        })
        .default({}),
    )
    .handler(async ({ input, context }) => {
      const gens = await db
        .select()
        .from(schema.generations)
        .where(
          and(
            eq(schema.generations.userId, context.user.id),
            eq(schema.generations.status, "completed"),
          ),
        )
        .orderBy(desc(schema.generations.createdAt));

      const wmIds = gens.map((g) => g.watermarkedAssetId).filter(Boolean) as string[];
      if (wmIds.length === 0) return [];

      const assets = await db
        .select()
        .from(schema.assets)
        .where(and(inArray(schema.assets.id, wmIds), isNull(schema.assets.deletedAt)));
      const assetById = new Map(assets.map((a) => [a.id, a]));

      const projectIds = [...new Set(gens.map((g) => g.projectId))];
      const projects = await db
        .select()
        .from(schema.projects)
        .where(
          and(inArray(schema.projects.id, projectIds), isNull(schema.projects.deletedAt)),
        );
      const projectById = new Map(projects.map((p) => [p.id, p]));

      let items = gens
        .map((g) => {
          const asset = g.watermarkedAssetId ? assetById.get(g.watermarkedAssetId) : undefined;
          const project = projectById.get(g.projectId);
          if (!asset || !project) return null;
          return { generation: g, asset, project };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (input.savedOnly) items = items.filter((x) => x.generation.saved);
      if (input.style) items = items.filter((x) => x.generation.stylePreset === input.style);
      if (input.subjectType) {
        const st = input.subjectType.toLowerCase();
        items = items.filter((x) => {
          if (x.project.subjectType?.toLowerCase() === st) return true;
          if (!x.generation.analysisJson) return false;
          try {
            const a = JSON.parse(x.generation.analysisJson) as { subject_type?: string };
            return a.subject_type?.toLowerCase() === st;
          } catch {
            return false;
          }
        });
      }
      if (input.search) {
        const q = input.search.toLowerCase();
        items = items.filter(
          (x) =>
            x.project.title.toLowerCase().includes(q) ||
            (x.generation.userPrompt ?? "").toLowerCase().includes(q) ||
            (x.generation.stylePreset ?? "").toLowerCase().includes(q) ||
            (x.generation.lens ?? "").toLowerCase().includes(q) ||
            (x.generation.lighting ?? "").toLowerCase().includes(q),
        );
      }

      return Promise.all(
        items.slice(0, 120).map(async (x) => ({
          generationId: x.generation.id,
          assetId: x.asset.id,
          projectId: x.project.id,
          projectTitle: x.project.title,
          subjectType: x.project.subjectType,
          style: x.generation.stylePreset,
          lens: x.generation.lens,
          lighting: x.generation.lighting,
          saved: x.generation.saved,
          qualityScore: x.generation.qualityScore,
          createdAt: x.generation.createdAt,
          url: await signedGetUrl(x.asset.storageKey),
          width: x.asset.width,
          height: x.asset.height,
        })),
      );
    }),
};
