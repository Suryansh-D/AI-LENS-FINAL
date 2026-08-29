import { z } from "zod";
import { desc, eq, isNull, or } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { signedGetUrl } from "../lib/s3";

const CATEGORIES = [
  "Portrait",
  "Studio",
  "Fashion",
  "Product",
  "Food",
  "Interior",
  "Automotive",
  "Pet",
  "Travel",
  "Street",
  "Cinematic",
  "Corporate",
] as const;

async function resolveUrl(ref: typeof schema.referenceImages.$inferSelect) {
  if (ref.storageKey) {
    try {
      return await signedGetUrl(ref.storageKey);
    } catch {
      return ref.imageUrl ?? null;
    }
  }
  return ref.imageUrl ?? null;
}

export const references = {
  categories: authed.handler(async () => [...CATEGORIES]),

  list: authed
    .input(
      z
        .object({
          category: z.string().max(40).optional(),
          mineOnly: z.boolean().optional(),
        })
        .default({}),
    )
    .handler(async ({ input, context }) => {
      const rows = await db
        .select()
        .from(schema.referenceImages)
        .where(
          or(
            isNull(schema.referenceImages.userId),
            eq(schema.referenceImages.userId, context.user.id),
          ),
        )
        .orderBy(desc(schema.referenceImages.createdAt));

      let items = rows;
      if (input.mineOnly) items = items.filter((r) => r.userId === context.user.id);
      if (input.category && input.category !== "All") {
        items = items.filter((r) => r.category === input.category);
      }

      return Promise.all(
        items.map(async (r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          url: await resolveUrl(r),
          sourceUrl: r.sourceUrl,
          sourceName: r.sourceName,
          tags: r.tagsJson ? (JSON.parse(r.tagsJson) as string[]) : [],
          stylePrompt: r.stylePrompt,
          lensHint: r.lensHint,
          lightingHint: r.lightingHint,
          colorGradeHint: r.colorGradeHint,
          isMine: r.userId === context.user.id,
        })),
      );
    }),

  uploadUserReference: authed
    .input(
      z.object({
        storageKey: z.string().min(1),
        title: z.string().min(1).max(120),
        category: z.enum(CATEGORIES),
        stylePrompt: z.string().max(500).optional(),
        lensHint: z.string().max(120).optional(),
        lightingHint: z.string().max(120).optional(),
        colorGradeHint: z.string().max(120).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      if (!input.storageKey.startsWith(`users/${context.user.id}/`)) {
        throw new ORPCError("FORBIDDEN", { message: "Invalid storage key" });
      }
      const [row] = await db
        .insert(schema.referenceImages)
        .values({
          userId: context.user.id,
          title: input.title,
          category: input.category,
          storageKey: input.storageKey,
          sourceName: "Your upload",
          stylePrompt: input.stylePrompt ?? null,
          lensHint: input.lensHint ?? null,
          lightingHint: input.lightingHint ?? null,
          colorGradeHint: input.colorGradeHint ?? null,
        })
        .returning();
      return { ...row!, url: await resolveUrl(row!) };
    }),

  importPinterestUrl: authed
    .input(z.object({ url: z.string().url().max(500) }))
    .handler(async ({ input, context }) => {
      let host: string;
      try {
        host = new URL(input.url).hostname;
      } catch {
        throw new ORPCError("BAD_REQUEST", { message: "Invalid URL" });
      }
      if (!/(^|\.)pinterest\.[a-z.]+$|(^|\.)pin\.it$/.test(host)) {
        throw new ORPCError("BAD_REQUEST", { message: "Only Pinterest pin URLs are supported" });
      }
      // Best-effort official oEmbed lookup. No scraping.
      const oembed = `https://www.pinterest.com/oembed.json?url=${encodeURIComponent(input.url)}`;
      let data: { title?: string; thumbnail_url?: string; provider_name?: string } | null = null;
      try {
        const res = await fetch(oembed, { signal: AbortSignal.timeout(8000) });
        if (res.ok) data = (await res.json()) as typeof data;
      } catch {
        data = null;
      }
      if (!data?.thumbnail_url) {
        throw new ORPCError("BAD_REQUEST", {
          message:
            "Could not import this pin. Pinterest import is limited without an API token. Try uploading the reference image instead.",
        });
      }
      const [row] = await db
        .insert(schema.referenceImages)
        .values({
          userId: context.user.id,
          title: data.title?.slice(0, 120) || "Pinterest reference",
          category: "Cinematic",
          imageUrl: data.thumbnail_url,
          sourceUrl: input.url,
          sourceName: "Pinterest",
        })
        .returning();
      return { ...row!, url: row!.imageUrl };
    }),

  remove: authed.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [row] = await db
      .select()
      .from(schema.referenceImages)
      .where(eq(schema.referenceImages.id, input.id));
    if (!row || row.userId !== context.user.id) {
      throw new ORPCError("NOT_FOUND", { message: "Reference not found" });
    }
    await db.delete(schema.referenceImages).where(eq(schema.referenceImages.id, input.id));
    return { ok: true };
  }),
};
