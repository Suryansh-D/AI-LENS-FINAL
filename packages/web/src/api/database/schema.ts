import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export * from "./auth-schema";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

export const projects = sqliteTable("projects", {
  id: id(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  mode: text("mode").notNull(), // upload | prompt
  subjectType: text("subject_type"),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
});

export const assets = sqliteTable("assets", {
  id: id(),
  userId: text("user_id").notNull(),
  projectId: text("project_id"),
  type: text("type").notNull(), // original | reference | output | watermarked_output
  storageKey: text("storage_key").notNull(),
  width: integer("width"),
  height: integer("height"),
  mimeType: text("mime_type"),
  size: integer("size"),
  metadataJson: text("metadata_json"),
  createdAt: createdAt(),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
});

export const generations = sqliteTable("generations", {
  id: id(),
  userId: text("user_id").notNull(),
  projectId: text("project_id").notNull(),
  sourceAssetId: text("source_asset_id"),
  outputAssetId: text("output_asset_id"),
  watermarkedAssetId: text("watermarked_asset_id"),
  userPrompt: text("user_prompt"),
  analysisJson: text("analysis_json"),
  enhancedPrompt: text("enhanced_prompt"),
  negativePrompt: text("negative_prompt"),
  stylePreset: text("style_preset"),
  referenceImageId: text("reference_image_id"),
  lens: text("lens"),
  lighting: text("lighting"),
  aperture: text("aperture"),
  retouchStrength: text("retouch_strength"),
  aspectRatio: text("aspect_ratio"),
  outputSize: text("output_size"),
  variationIndex: integer("variation_index").notNull().default(1),
  batchId: text("batch_id"),
  saved: integer("saved", { mode: "boolean" }).notNull().default(false),
  modelProvider: text("model_provider"),
  modelName: text("model_name"),
  status: text("status").notNull().default("queued"), // queued | running | completed | failed
  qualityScore: real("quality_score"),
  qualityReportJson: text("quality_report_json"),
  errorMessage: text("error_message"),
  createdAt: createdAt(),
});

export const stylePresets = sqliteTable("style_presets", {
  id: id(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  promptFragment: text("prompt_fragment").notNull(),
  lensDefault: text("lens_default"),
  lightingDefault: text("lighting_default"),
  colorGradeDefault: text("color_grade_default"),
  previewImageUrl: text("preview_image_url"),
  createdAt: createdAt(),
});

export const referenceImages = sqliteTable("reference_images", {
  id: id(),
  userId: text("user_id"), // null = curated global reference
  title: text("title").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  storageKey: text("storage_key"),
  sourceUrl: text("source_url"),
  sourceName: text("source_name"),
  tagsJson: text("tags_json"),
  stylePrompt: text("style_prompt"),
  lensHint: text("lens_hint"),
  lightingHint: text("lighting_hint"),
  colorGradeHint: text("color_grade_hint"),
  createdAt: createdAt(),
});

export const usageLogs = sqliteTable("usage_logs", {
  id: id(),
  userId: text("user_id").notNull(),
  action: text("action").notNull(),
  metadataJson: text("metadata_json"),
  createdAt: createdAt(),
});
