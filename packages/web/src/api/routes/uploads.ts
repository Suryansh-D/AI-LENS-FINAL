import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { assertRateLimit } from "../middleware/rate-limit";
import { db } from "../database";
import * as schema from "../database/schema";
import { getObjectBuffer, signedGetUrl, signedPutUrl, storageConfigured } from "../lib/s3";
import { imageDimensions } from "../lib/watermark";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_SIZE = 15 * 1024 * 1024;

export const uploads = {
  presign: authed
    .input(
      z.object({
        filename: z.string().min(1).max(200),
        contentType: z.string(),
        size: z.number().int().positive(),
      }),
    )
    .handler(async ({ input, context }) => {
      if (!storageConfigured()) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Storage is not configured" });
      }
      const ext = ALLOWED_TYPES[input.contentType.toLowerCase()];
      if (!ext) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Unsupported file type. Use JPG, PNG, or WebP.",
        });
      }
      if (input.size > MAX_SIZE) {
        throw new ORPCError("BAD_REQUEST", { message: "File too large. Max size is 15 MB." });
      }
      assertRateLimit(context.user.id, "upload", 40, 10 * 60 * 1000);
      const safe = input.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const key = `users/${context.user.id}/uploads/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safe}`;
      const url = await signedPutUrl(key, input.contentType);
      return { url, key };
    }),

  register: authed
    .input(
      z.object({
        key: z.string().min(1),
        projectId: z.string().nullish(),
        type: z.enum(["original", "reference"]),
        contentType: z.string(),
        size: z.number().int().positive(),
      }),
    )
    .handler(async ({ input, context }) => {
      if (!input.key.startsWith(`users/${context.user.id}/`)) {
        throw new ORPCError("FORBIDDEN", { message: "Invalid storage key" });
      }
      if (input.projectId) {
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
      }
      const buffer = await getObjectBuffer(input.key);
      const dims = await imageDimensions(buffer);
      const [asset] = await db
        .insert(schema.assets)
        .values({
          userId: context.user.id,
          projectId: input.projectId ?? null,
          type: input.type,
          storageKey: input.key,
          width: dims.width,
          height: dims.height,
          mimeType: input.contentType,
          size: input.size,
        })
        .returning();
      await db.insert(schema.usageLogs).values({
        userId: context.user.id,
        action: "upload",
        metadataJson: JSON.stringify({ assetId: asset!.id, type: input.type }),
      });
      return { ...asset!, url: await signedGetUrl(asset!.storageKey) };
    }),
};
