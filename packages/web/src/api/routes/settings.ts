import { z } from "zod";
import { eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { deleteObject } from "../lib/s3";

export const settings = {
  storageUsage: authed.handler(async ({ context }) => {
    const rows = await db
      .select({ size: schema.assets.size, type: schema.assets.type })
      .from(schema.assets)
      .where(eq(schema.assets.userId, context.user.id));
    const totalBytes = rows.reduce((sum, r) => sum + (r.size ?? 0), 0);
    const gens = await db
      .select({ id: schema.generations.id })
      .from(schema.generations)
      .where(eq(schema.generations.userId, context.user.id));
    return {
      totalBytes,
      assetCount: rows.length,
      generationCount: gens.length,
    };
  }),

  deleteAccount: authed
    .input(z.object({ confirm: z.literal("DELETE") }))
    .handler(async ({ input: _input, context }) => {
      const userId = context.user.id;

      // Best-effort storage cleanup
      const userAssets = await db
        .select({ storageKey: schema.assets.storageKey })
        .from(schema.assets)
        .where(eq(schema.assets.userId, userId));
      for (const a of userAssets) {
        try {
          await deleteObject(a.storageKey);
        } catch {
          // best effort
        }
      }
      const userRefs = await db
        .select({ storageKey: schema.referenceImages.storageKey })
        .from(schema.referenceImages)
        .where(eq(schema.referenceImages.userId, userId));
      for (const r of userRefs) {
        if (!r.storageKey) continue;
        try {
          await deleteObject(r.storageKey);
        } catch {
          // best effort
        }
      }

      // App data
      await db.delete(schema.generations).where(eq(schema.generations.userId, userId));
      await db.delete(schema.assets).where(eq(schema.assets.userId, userId));
      await db.delete(schema.projects).where(eq(schema.projects.userId, userId));
      await db.delete(schema.referenceImages).where(eq(schema.referenceImages.userId, userId));
      await db.delete(schema.usageLogs).where(eq(schema.usageLogs.userId, userId));

      // Auth data
      await db.delete(schema.session).where(eq(schema.session.userId, userId));
      await db.delete(schema.account).where(eq(schema.account.userId, userId));
      const deleted = await db
        .delete(schema.user)
        .where(eq(schema.user.id, userId))
        .returning({ id: schema.user.id });
      if (deleted.length === 0) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Account deletion failed" });
      }
      return { ok: true };
    }),
};
