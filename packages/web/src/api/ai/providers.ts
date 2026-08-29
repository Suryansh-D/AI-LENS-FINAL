import { generateText } from "ai";
import { gateway, MODELS } from "./gateway";
import {
  ANALYSIS_SYSTEM_PROMPT,
  COMPOSER_SYSTEM_PROMPT,
  ENHANCE_SYSTEM_PROMPT,
  QUALITY_SYSTEM_PROMPT,
  optionLanguage,
} from "./prompts";

/**
 * Provider adapter layer. All AI calls go through these interfaces so the
 * underlying models can be swapped later by changing env vars or one adapter.
 */

function extractJson(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export interface ImageAnalysis {
  subject_type: string;
  main_subject_description: string;
  identity_sensitive_details: string[];
  what_must_be_preserved: string[];
  current_quality_issues: string[];
  lighting_issues: string[];
  composition_issues: string[];
  background_issues: string[];
  skin_or_material_details_to_preserve: string[];
  professional_style_recommendations: string[];
  best_style_preset: string;
  best_lens: string;
  best_lighting: string;
  best_aperture_feel: string;
  best_retouch_strength: string;
  best_aspect_ratio: string;
  safe_creative_changes: string[];
  forbidden_changes: string[];
}

/** imageAnalysisProvider: vision model analyzes the uploaded image. */
export async function analyzeImage(image: Buffer, mimeType: string): Promise<ImageAnalysis> {
  const { text } = await generateText({
    model: gateway(MODELS.vision),
    system: ANALYSIS_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "Analyze this image for professional photo enhancement. Return only valid JSON." },
          { type: "image", image, mediaType: mimeType },
        ],
      },
    ],
  });
  return extractJson(text) as unknown as ImageAnalysis;
}

export interface ComposedBrief {
  shoot_direction: string;
  subject_lock_summary: string;
  preserve: string[];
  enhance: string[];
  safe_creative_changes: string[];
  forbidden_changes: string[];
  lens_recommendation: string;
  lighting_recommendation: string;
  aperture_recommendation: string;
  style_recommendation: string;
  color_grade: string;
  retouch_instruction: string;
  variation_1_prompt: string;
  variation_2_prompt: string;
  negative_prompt: string;
  quality_checklist: string[];
}

/** One "Selected ..." brief line; Auto is mode-aware: preserve the source in upload mode, photographer's choice in prompt mode. */
function selectedLine(
  label: string,
  kind: "lens" | "lighting" | "aperture" | "retouch" | null,
  value: string,
  fallback: string,
  mode: "upload" | "prompt",
) {
  if (value === "Auto") {
    if (mode === "upload") {
      return `Selected ${label}: Auto. Preserve the source photo's existing ${label} exactly as it is and only refine it subtly. Never replace it with a new creative choice.`;
    }
    return `Selected ${label}: Auto. Photographer's choice: pick the single best professional ${label} for this exact subject and shot, and state your pick explicitly in both variation prompts.`;
  }
  if (!kind) return `Selected ${label}: ${value}`;
  return `Selected ${label}: ${value}. Required rendering: ${optionLanguage(kind, value) || fallback}`;
}

/** promptComposerProvider: text model turns settings + analysis into a technical brief. */
export async function composeBrief(params: {
  userPrompt: string;
  analysis: ImageAnalysis | null;
  style: string;
  lens: string;
  lighting: string;
  aperture: string;
  retouchStrength: string;
  aspectRatio: string;
  referenceHints: string | null;
  mode: "upload" | "prompt";
}): Promise<ComposedBrief> {
  const { text } = await generateText({
    model: gateway(MODELS.text),
    system: COMPOSER_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          `Mode: ${params.mode === "upload" ? "Image-to-image professional enhancement of an uploaded photo" : "Text-to-image professional photograph generation"}`,
          `User prompt: ${params.userPrompt || "None. Infer a tasteful professional direction."}`,
          selectedLine("style preset", null, params.style, "", params.mode),
          selectedLine("lens", "lens", params.lens, "match the named lens character", params.mode),
          selectedLine("lighting", "lighting", params.lighting, "match the named lighting", params.mode),
          selectedLine("aperture feel", "aperture", params.aperture, "match the named aperture depth", params.mode),
          selectedLine("retouch strength", "retouch", params.retouchStrength, "match the named retouch level", params.mode),
          "Every selected setting that is not Auto is a hard requirement. Both variation prompts must restate the non-Auto lens framing, aperture depth of field, and lighting explicitly and must never contradict them. For any setting set to Auto: when a source photo is uploaded, preserve that aspect of the source exactly and only refine it subtly; when there is no source photo, choose the best professional value and commit to it identically in both variation prompts.",
          `Selected aspect ratio: ${params.aspectRatio}`,
          params.referenceHints ? `Style reference hints: ${params.referenceHints}` : "",
          params.analysis ? `Image analysis JSON:\n${JSON.stringify(params.analysis, null, 2)}` : "",
          "Return only valid JSON.",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ],
  });
  return extractJson(text) as unknown as ComposedBrief;
}

export interface EnhanceResult {
  prompt: string;
  stylePreset: string | null;
  lens: string | null;
  lighting: string | null;
  aperture: string | null;
  aspectRatio: string | null;
  retouchStrength: string | null;
}

export interface EnhanceCandidates {
  presets: string[];
  lenses: string[];
  lightings: string[];
  apertures: string[];
  ratios: string[];
  retouches: string[];
}

/** promptEnhancerProvider: text model rewrites the prompt and suggests settings. */
export async function enhancePrompt(params: {
  prompt: string;
  referenceName: string | null;
  hasSource: boolean;
  candidates: EnhanceCandidates;
}): Promise<EnhanceResult> {
  const { candidates } = params;
  const { text } = await generateText({
    model: gateway(MODELS.text),
    system: ENHANCE_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          `Mode: ${params.hasSource ? "Enhancing an uploaded photo with this direction" : "Generating a photo from text only"}`,
          `User prompt: ${params.prompt}`,
          params.referenceName ? `Selected style reference: ${params.referenceName}` : "",
          `Style preset candidates: ${candidates.presets.join(" | ")}`,
          `Lens candidates: ${candidates.lenses.join(" | ")}`,
          `Lighting candidates: ${candidates.lightings.join(" | ")}`,
          `Aperture candidates: ${candidates.apertures.join(" | ")}`,
          `Aspect ratio candidates: ${candidates.ratios.join(" | ")}`,
          `Retouch strength candidates: ${candidates.retouches.join(" | ")}`,
          "Return only valid JSON.",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ],
  });
  const raw = extractJson(text);
  const pick = (value: unknown, list: string[]) =>
    typeof value === "string" && list.includes(value) ? value : null;
  const rewritten = typeof raw.prompt === "string" ? raw.prompt.trim() : "";
  return {
    prompt: rewritten || params.prompt,
    stylePreset: pick(raw.stylePreset, candidates.presets),
    lens: pick(raw.lens, candidates.lenses),
    lighting: pick(raw.lighting, candidates.lightings),
    aperture: pick(raw.aperture, candidates.apertures),
    aspectRatio: pick(raw.aspectRatio, candidates.ratios),
    retouchStrength: pick(raw.retouchStrength, candidates.retouches),
  };
}

const ASPECT_MAP: Record<string, string> = {
  "1:1 square": "1:1",
  "4:5 Instagram portrait": "4:5",
  "3:4 portrait": "3:4",
  "2:3 vertical": "2:3",
  "9:16 story": "9:16",
  "16:9 landscape": "16:9",
  "3:2 camera": "3:2",
  "LinkedIn profile": "1:1",
  "YouTube thumbnail": "16:9",
};

const SIZE_MAP: Record<string, string> = {
  Standard: "1K",
  HD: "1K",
  "2K": "2K",
  "4K": "4K",
};

/** imageEditProvider + imageGenerationProvider: image model via the AI gateway. */
export async function generateImage(params: {
  prompt: string;
  sourceImage: { buffer: Buffer; mimeType: string } | null;
  referenceImage: { buffer: Buffer; mimeType: string } | null;
  aspectRatio: string;
  outputSize: string;
}): Promise<{ buffer: Buffer; mediaType: string }> {
  const content: Array<
    | { type: "text"; text: string }
    | { type: "image"; image: Buffer; mediaType: string }
  > = [{ type: "text", text: params.prompt }];

  if (params.sourceImage) {
    content.push({
      type: "image",
      image: params.sourceImage.buffer,
      mediaType: params.sourceImage.mimeType,
    });
  }
  if (params.referenceImage) {
    content.push({
      type: "image",
      image: params.referenceImage.buffer,
      mediaType: params.referenceImage.mimeType,
    });
  }

  const imageConfig: Record<string, string> = {};
  const ar = ASPECT_MAP[params.aspectRatio];
  if (ar) imageConfig.aspectRatio = ar;
  const size = SIZE_MAP[params.outputSize];
  if (size) imageConfig.imageSize = size;

  const { files } = await generateText({
    model: gateway(MODELS.image),
    providerOptions: {
      google: {
        responseModalities: ["TEXT", "IMAGE"],
        ...(Object.keys(imageConfig).length ? { imageConfig } : {}),
      },
    },
    messages: [{ role: "user", content }],
  });

  const file = files?.find((f) => f.mediaType?.startsWith("image/"));
  if (!file) throw new Error("Image model returned no image");
  return { buffer: Buffer.from(file.uint8Array), mediaType: file.mediaType ?? "image/png" };
}

export interface QualityReport {
  subject_preservation_score: number;
  identity_preservation_score: number;
  professional_quality_score: number;
  artifact_score: number;
  prompt_following_score: number;
  skin_or_material_realism_score: number;
  passed: boolean;
  issues: string[];
  changes_made?: string[];
  recommended_fix_prompt: string;
}

/** qualityCheckProvider: vision model compares original and output. */
export async function qualityCheck(params: {
  original: { buffer: Buffer; mimeType: string } | null;
  output: { buffer: Buffer; mimeType: string };
  brief: string;
}): Promise<QualityReport> {
  const content: Array<
    | { type: "text"; text: string }
    | { type: "image"; image: Buffer; mediaType: string }
  > = [];

  if (params.original) {
    content.push({ type: "text", text: "Image 1 is the ORIGINAL source image." });
    content.push({
      type: "image",
      image: params.original.buffer,
      mediaType: params.original.mimeType,
    });
    content.push({ type: "text", text: "Image 2 is the GENERATED output." });
  } else {
    content.push({
      type: "text",
      text: "No original image. This was a prompt-only generation. Score professional quality, artifacts, and prompt following. Set subject and identity preservation to 100 if the subject is coherent.",
    });
  }
  content.push({
    type: "image",
    image: params.output.buffer,
    mediaType: params.output.mimeType,
  });
  content.push({
    type: "text",
    text: `Generation brief that was used:\n${params.brief}\n\nReturn only valid JSON.`,
  });

  const { text } = await generateText({
    model: gateway(MODELS.quality),
    system: QUALITY_SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });
  return extractJson(text) as unknown as QualityReport;
}
