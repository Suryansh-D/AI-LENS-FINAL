import { z } from "zod";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { signedGetUrl } from "../lib/s3";

async function withUrl<T extends { storageKey: string }>(row: T) {
  return { ...row, url: await signedGetUrl(row.storageKey) };
}

export const projects = {
  create: authed
    .input(
      z.object({
        title: z.string().min(1).max(120).default("Untitled shoot"),
        mode: z.enum(["upload", "prompt"]),
      }),
    )
    .handler(async ({ input, context }) => {
      const [project] = await db
        .insert(schema.projects)
        .values({ userId: context.user.id, title: input.title, mode: input.mode })
        .returning();
      return project!;
    }),

  list: authed.handler(async ({ context }) => {
    const rows = await db
      .select()
      .from(schema.projects)
      .where(and(eq(schema.projects.userId, context.user.id), isNull(schema.projects.deletedAt)))
      .orderBy(desc(schema.projects.updatedAt));

    if (rows.length === 0) return [];
    const ids = rows.map((p) => p.id);
    const assets = await db
      .select()
      .from(schema.assets)
      .where(
        and(
          eq(schema.assets.userId, context.user.id),
          inArray(schema.assets.projectId, ids),
          isNull(schema.assets.deletedAt),
        ),
      )
      .orderBy(desc(schema.assets.createdAt));

    return Promise.all(
      rows.map(async (p) => {
        const cover =
          assets.find((a) => a.projectId === p.id && a.type === "watermarked_output") ??
          assets.find((a) => a.projectId === p.id && a.type === "original");
        const outputs = assets.filter(
          (a) => a.projectId === p.id && a.type === "watermarked_output",
        ).length;
        return {
          ...p,
          outputs,
          coverUrl: cover ? await signedGetUrl(cover.storageKey) : null,
        };
      }),
    );
  }),

  get: authed.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [project] = await db
      .select()
      .from(schema.projects)
      .where(
        and(
          eq(schema.projects.id, input.id),
          eq(schema.projects.userId, context.user.id),
          isNull(schema.projects.deletedAt),
        ),
      );
    if (!project) throw new ORPCError("NOT_FOUND", { message: "Project not found" });

    const assets = await db
      .select()
      .from(schema.assets)
      .where(
        and(
          eq(schema.assets.projectId, project.id),
          eq(schema.assets.userId, context.user.id),
          isNull(schema.assets.deletedAt),
        ),
      )
      .orderBy(desc(schema.assets.createdAt));

    const generations = await db
      .select()
      .from(schema.generations)
      .where(
        and(
          eq(schema.generations.projectId, project.id),
          eq(schema.generations.userId, context.user.id),
        ),
      )
      .orderBy(desc(schema.generations.createdAt));

    const assetsWithUrls = await Promise.all(assets.map(withUrl));
    return { project, assets: assetsWithUrls, generations };
  }),

  rename: authed
    .input(z.object({ id: z.string(), title: z.string().min(1).max(120) }))
    .handler(async ({ input, context }) => {
      await db
        .update(schema.projects)
        .set({ title: input.title, updatedAt: new Date() })
        .where(and(eq(schema.projects.id, input.id), eq(schema.projects.userId, context.user.id)));
      return { ok: true };
    }),

  remove: authed.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const now = new Date();
    await db
      .update(schema.projects)
      .set({ deletedAt: now })
      .where(and(eq(schema.projects.id, input.id), eq(schema.projects.userId, context.user.id)));
    await db
      .update(schema.assets)
      .set({ deletedAt: now })
      .where(
        and(eq(schema.assets.projectId, input.id), eq(schema.assets.userId, context.user.id)),
      );
    await db.insert(schema.usageLogs).values({
      userId: context.user.id,
      action: "delete_project",
      metadataJson: JSON.stringify({ projectId: input.id }),
    });
    return { ok: true };
  }),
};

export const assetsRoute = {
  get: authed.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [asset] = await db
      .select()
      .from(schema.assets)
      .where(
        and(
          eq(schema.assets.id, input.id),
          eq(schema.assets.userId, context.user.id),
          isNull(schema.assets.deletedAt),
        ),
      );
    if (!asset) throw new ORPCError("NOT_FOUND", { message: "Asset not found" });
    return withUrl(asset);
  }),

  remove: authed.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [asset] = await db
      .select()
      .from(schema.assets)
      .where(and(eq(schema.assets.id, input.id), eq(schema.assets.userId, context.user.id)));
    if (!asset) throw new ORPCError("NOT_FOUND", { message: "Asset not found" });
    await db
      .update(schema.assets)
      .set({ deletedAt: new Date() })
      .where(eq(schema.assets.id, input.id));
    await db.insert(schema.usageLogs).values({
      userId: context.user.id,
      action: "delete_asset",
      metadataJson: JSON.stringify({ assetId: input.id }),
    });
    return { ok: true };
  }),
};
