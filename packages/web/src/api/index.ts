import type { RouterClient } from "@orpc/server";
import { and, eq, isNull } from "drizzle-orm";
import { createApp } from "./__core/app";
import { auth } from "./auth";
import { db } from "./database";
import * as schema from "./database/schema";
import { getObjectBuffer } from "./lib/s3";
import { convertImage } from "./lib/watermark";
import { ping } from "./routes/ping";
import { projects, assetsRoute } from "./routes/projects";
import { uploads } from "./routes/uploads";
import { ai } from "./routes/generate";
import { library } from "./routes/library";
import { references } from "./routes/references";
import { settings } from "./routes/settings";
import { presets } from "./routes/presets";
import { credits } from "./routes/credits";
import { admin } from "./routes/admin";

export const router = {
  ping,
  projects,
  assets: assetsRoute,
  uploads,
  ai,
  library,
  references,
  settings,
  presets,
  credits,
  admin,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

// Better Auth handler
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// Download route: converts a watermarked output (or any owned asset) to the requested format
app.get("/api/download/:assetId", async (c) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Sign in required" }, 401);

  const assetId = c.req.param("assetId");
  const formatParam = (c.req.query("format") ?? "png").toLowerCase();
  const format = (["png", "jpg", "jpeg", "webp"].includes(formatParam) ? formatParam : "png")
    .replace("jpeg", "jpg") as "png" | "jpg" | "webp";

  const [asset] = await db
    .select()
    .from(schema.assets)
    .where(
      and(
        eq(schema.assets.id, assetId),
        eq(schema.assets.userId, session.user.id),
        isNull(schema.assets.deletedAt),
      ),
    );
  if (!asset) return c.json({ error: "Not found" }, 404);

  try {
    const source = await getObjectBuffer(asset.storageKey);
    const { buffer, contentType } = await convertImage(source, format);
    const filename = `ai-lens-${assetId.slice(0, 8)}.${format}`;
    return c.body(new Uint8Array(buffer), 200, {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    });
  } catch {
    return c.json({ error: "Download failed" }, 500);
  }
});

export default app;
