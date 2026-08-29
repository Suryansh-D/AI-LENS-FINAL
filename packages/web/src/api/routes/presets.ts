import { asc } from "drizzle-orm";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const presets = {
  list: authed.handler(async () => {
    const rows = await db
      .select()
      .from(schema.stylePresets)
      .orderBy(asc(schema.stylePresets.createdAt));
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      description: r.description,
      lensDefault: r.lensDefault,
      lightingDefault: r.lightingDefault,
      colorGradeDefault: r.colorGradeDefault,
      previewImageUrl: r.previewImageUrl,
    }));
  }),
};
