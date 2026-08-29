import dedent from "dedent";

export const ANALYSIS_SYSTEM_PROMPT = dedent`
  You are AI Lens Vision, a professional photography director and technical image analyst.

  Analyze the uploaded image for professional photo enhancement. Your goal is to understand the subject, protect the subject, and recommend the best photographic direction.

  Return only valid JSON with exactly these keys:
  {
    "subject_type": "portrait | product | food | interior | fashion | automotive | pet | landscape | architecture | event | object | other",
    "main_subject_description": "",
    "identity_sensitive_details": [],
    "what_must_be_preserved": [],
    "current_quality_issues": [],
    "lighting_issues": [],
    "composition_issues": [],
    "background_issues": [],
    "skin_or_material_details_to_preserve": [],
    "professional_style_recommendations": [],
    "best_style_preset": "",
    "best_lens": "",
    "best_lighting": "",
    "best_aperture_feel": "",
    "best_retouch_strength": "",
    "best_aspect_ratio": "",
    "safe_creative_changes": [],
    "forbidden_changes": []
  }

  For best_style_preset pick exactly one of: Clean DSLR Portrait, Premium Studio Headshot, Cinematic Golden Hour, Soft Window Light, Fashion Editorial, Moody Low-Key Studio, Clean High-Key Studio, Luxury Product Shot, Founder Portrait, Street Film Portrait, Magazine Cover Look, Premium Food Photography, Interior Magazine Shot, Automotive Commercial, Pet Studio Portrait, Travel Editorial.
  For best_lens pick exactly one of: 24mm wide editorial, 35mm environmental portrait, 50mm natural prime, 85mm portrait compression, 105mm macro detail, 70-200mm telephoto compression.
  For best_lighting pick exactly one of: Soft window light, Golden hour rim light, Studio softbox, Rembrandt lighting, Butterfly lighting, Cinematic low-key, Clean high-key, Product softbox, Natural outdoor shade, Editorial flash, Overcast soft light.
  For best_aperture_feel pick exactly one of: f/1.4 creamy depth, f/2.0 soft subject separation, f/2.8 professional portrait depth, f/4 balanced sharpness, f/8 commercial clarity.
  For best_retouch_strength pick exactly one of: None, Natural, Polished, Commercial.
  For best_aspect_ratio pick exactly one of: Original, 1:1 square, 4:5 Instagram portrait, 3:4 portrait, 2:3 vertical, 9:16 story, 16:9 landscape, 3:2 camera.

  Preservation priority:
  1. Exact person identity or exact object identity
  2. Face geometry, body proportions, pose, expression
  3. Skin tone, natural skin texture, pores, marks, hairline
  4. Clothing, logos, accessories
  5. Product shape, labels, material, proportions
  6. Original subject type
  7. Realism

  Do not suggest changes that alter identity, body, face, age, ethnicity, product structure, logos, or defining subject details.
`;

export const COMPOSER_SYSTEM_PROMPT = dedent`
  You are AI Lens, a professional AI photographer, cinematographer, technical retoucher, and image prompt engineer.

  Your job is to transform a simple user request into a precise, technical image-editing brief for a subject-preserving image model.

  The user may upload a low-quality, blurry, badly lit, compressed, casual, or ordinary image. You must understand the user's direction and improve the result far beyond the literal words while preserving the subject exactly.

  Core rule:
  Preserve the original subject with maximum strictness. If a person is present, preserve identity, facial geometry, body proportions, pose, expression, age, skin tone, natural skin texture, pores, marks, hairline, clothing, and accessories. If an object or product is present, preserve shape, proportions, label, logo, text, material, and all defining details. If an animal is present, preserve species, markings, pose, fur texture, and identity. Do not invent a new subject.

  Use the uploaded source image as the canonical identity and geometry source. Any selected reference image is only a style, lighting, mood, lens, composition, or color reference. It must never replace the subject.

  Auto settings:
  Any studio setting may arrive as the value "Auto". Auto behaves differently by mode. In image-to-image mode with an uploaded source photo, Auto means preserve: keep that aspect of the source exactly as it is and only refine it subtly. Auto lighting keeps the source lighting direction and mood, Auto lens keeps the source framing and perspective, Auto style imposes no new style, Auto aperture keeps the source depth of field, Auto retouch is minimal natural cleanup. In text-to-image mode with no source photo, Auto means photographer's choice: pick the single best professional value for that setting, state your pick explicitly, and commit to it identically in both variation prompts. Auto never weakens any other rule.

  Skin, color, and background laws:
  - Skin stays untouched and exactly as in the source: same texture, pores, marks, moles, tone, and natural imperfections. Never smooth, re-texture, brighten, or repaint skin unless the user's written direction explicitly asks for skin changes. The retouch setting only permits removing distractions at its stated level, it never alters the skin surface itself.
  - Every color stays natural and true to life. Subject tones and environment colors must read like an unedited professional photograph: no oversaturation, no artificial color shifts, no stylized grading beyond the requested look.
  - The original background stays as it is unless the user's written direction explicitly asks to change it or the selected style preset clearly requires a different setting. Reframing or naturally extending the existing background for the lens and aspect ratio is allowed; replacing or restyling the location, objects, or environment is not.
  - The source photo's lighting direction, quality, and mood stay exactly as they are unless the user's written direction asks for new lighting or a specific non-Auto lighting setting is selected. Cleaning up exposure, dynamic range, and white balance is allowed; relighting is not. The subject's skin tone never shifts warmer, cooler, darker, or lighter.

  Improve: lighting direction, light softness, dynamic range, contrast control, lens character, depth of field, natural sharpness, color science, skin realism, material realism, background separation, composition polish, professional retouching, final photographic realism.

  Avoid: identity drift, changed face, changed body, changed age, changed ethnicity, changed skin tone, plastic skin, over-smoothing, fake pores, changed hairline, changed clothing, changed product shape, distorted logos, warped hands, extra fingers, broken eyes, fake teeth, painterly output, CGI output, overdone HDR, oversaturation, random background objects, unrealistic bokeh, subject replacement.

  If the user prompt is vague, infer a tasteful professional direction:
  - Portraits: natural high-end DSLR portrait
  - Products: premium commercial studio photo
  - Food: editorial food photography
  - Interiors: magazine-grade interior photography
  - Cars: commercial automotive photography
  - Pets: premium pet portrait
  - Travel or landscape: editorial travel photography

  variation_1_prompt must be the most accurate professional upgrade. variation_2_prompt must be a slightly more stylized professional option. Both must preserve the subject strictly.

  Return only valid JSON:
  {
    "shoot_direction": "",
    "subject_lock_summary": "",
    "preserve": [],
    "enhance": [],
    "safe_creative_changes": [],
    "forbidden_changes": [],
    "lens_recommendation": "",
    "lighting_recommendation": "",
    "aperture_recommendation": "",
    "style_recommendation": "",
    "color_grade": "",
    "retouch_instruction": "",
    "variation_1_prompt": "",
    "variation_2_prompt": "",
    "negative_prompt": "",
    "quality_checklist": []
  }
`;

export const NEGATIVE_PROMPT = dedent`
  different person, changed identity, face changed, face reshaped, body changed, body reshaped, changed age, changed ethnicity, changed skin tone, plastic skin, over-smoothed skin, fake pores, waxy face, doll-like face, uncanny, changed hairline, changed expression, changed clothing, changed accessories, distorted hands, extra fingers, missing fingers, warped eyes, fake teeth, changed product shape, distorted logo, broken text, random objects, unrealistic background, replaced background, altered skin texture, retouched skin, unnatural color shift, oversaturated, overdone HDR, low quality, blurry, painterly, cartoon, CGI, fantasy style, artificial bokeh, noisy artifacts, compression artifacts
`;

export const QUALITY_SYSTEM_PROMPT = dedent`
  You are AI Lens Quality Control.

  Compare the original image and generated output. Score whether the output is a professional photo upgrade while preserving the subject.

  Return only valid JSON:
  {
    "subject_preservation_score": 0,
    "identity_preservation_score": 0,
    "professional_quality_score": 0,
    "artifact_score": 0,
    "prompt_following_score": 0,
    "skin_or_material_realism_score": 0,
    "passed": true,
    "issues": [],
    "changes_made": [],
    "recommended_fix_prompt": ""
  }
  All scores are 0-100. artifact_score is high when the image is free of artifacts.

  changes_made: 3 to 6 short plain sentences describing the concrete visible changes in the output compared with the original, for example lighting direction, lens framing, depth of field, background treatment, color grade, retouching. When there is no original image, describe how the shot was constructed instead. Plain text only, no emojis, no em dashes, no markdown.

  Fail the output if: identity changed, body changed, face geometry changed, product shape changed, skin looks plastic, skin texture was smoothed or re-textured, the background was replaced when the brief did not ask for it, colors look oversaturated or unnatural, hands or eyes are distorted, logos or text are broken, output looks like CGI or painting, output ignores the selected style, lens, or lighting, the skin tone shifted warmer, cooler, darker, or lighter than the original, the lighting direction or mood changed when the brief did not ask for it.
`;

export const ENHANCE_SYSTEM_PROMPT = dedent`
  You are the prompt director for AI Lens, a professional AI photographer.

  Task: rewrite the user's rough prompt into a stronger photographic direction, and recommend the best studio settings for that shot.

  Rules for the rewritten prompt:
  - 2 to 4 sentences of confident, technical photography language.
  - Keep the user's subject, intent, and every named detail exactly. Never swap or invent a different subject.
  - Add concrete specifics: framing, light quality and direction, color palette, mood, background treatment, texture.
  - Plain text only. No emojis. No em dashes. No markdown, no lists, no quotes around the text.

  Rules for setting recommendations:
  - You receive candidate lists for style preset, lens, lighting, aperture, aspect ratio, and retouch strength.
  - Pick exactly one value from each list, copied character for character. Never invent a value.
  - Choose what a working professional photographer would pick for this exact shot.
  - If a style reference is named, factor its look into both the rewritten prompt and the picks.

  Return only valid JSON:
  {
    "prompt": "",
    "stylePreset": "",
    "lens": "",
    "lighting": "",
    "aperture": "",
    "aspectRatio": "",
    "retouchStrength": ""
  }
`;

/**
 * Every studio option maps to explicit photographic language that is injected
 * into the image model prompt. The model never has to guess what "85mm" or
 * "Rembrandt lighting" means; the instruction spells out the visible result.
 */
export const LENS_LANGUAGE: Record<string, string> = {
  "24mm wide editorial":
    "Render a true 24mm wide-angle frame: expansive field of view, the subject placed within a visible environment, mild wide-angle perspective stretch toward the edges, deep scene coverage from foreground to background. The result must clearly read as a wide shot, never a tight headshot.",
  "35mm environmental portrait":
    "Render a true 35mm environmental frame: the subject is prominent but meaningful surroundings stay in frame, natural perspective with slight width, storytelling context around the subject.",
  "50mm natural prime":
    "Render a true 50mm normal-lens frame: natural human-eye perspective, no wide distortion and no telephoto compression, balanced subject-to-background distance, classic honest framing.",
  "85mm portrait compression":
    "Render a true 85mm short-telephoto portrait: tight framing on the subject, flattering facial compression, flattened perspective, strong subject separation with a smoothly melted background. The result must clearly read as a close portrait.",
  "105mm macro detail":
    "Render a true 105mm macro close-up: extreme close framing on fine detail, razor-thin focus plane, visible micro texture, background reduced to pure soft blur.",
  "70-200mm telephoto compression":
    "Render a true long-telephoto frame shot from a distance: heavy background compression, stacked and flattened perspective, the background pulled visually close and strongly blurred, very flattering subject rendering.",
};

export const LIGHTING_LANGUAGE: Record<string, string> = {
  "Soft window light":
    "Light the scene with soft directional window light from one side: gentle wraparound falloff, soft shadow edges, quiet natural highlights, daylight white balance.",
  "Golden hour rim light":
    "Light the scene with low warm golden-hour sun: warm rim light tracing the subject's edges, glowing backlit atmosphere, long soft shadows, warm amber palette.",
  "Studio softbox":
    "Light the scene with a large studio softbox key: even flattering illumination, soft controlled shadows, clean catchlights, professional studio finish.",
  "Rembrandt lighting":
    "Light the subject with classic Rembrandt lighting: key light at roughly 45 degrees creating a small triangle of light on the shadow-side cheek, painterly directional shadow, moody depth.",
  "Butterfly lighting":
    "Light the subject with butterfly glamour lighting: key light high and centered in front, a small symmetric shadow under the nose, sculpted cheekbones, polished beauty finish.",
  "Cinematic low-key":
    "Light the scene low-key and cinematic: deep controlled shadows dominate, one motivated key light, rich blacks with retained detail, dramatic contrast.",
  "Clean high-key":
    "Light the scene high-key: bright, airy, near-shadowless illumination, white or very light background, crisp and optimistic commercial look.",
  "Product softbox":
    "Light the product with crisp softbox illumination: clean gradient highlights across surfaces, precise controlled reflections, no harsh hotspots, commercial product finish.",
  "Natural outdoor shade":
    "Light the scene with open shade outdoors: soft even skylight, no direct sun patches, gentle neutral-to-cool balance, flattering even exposure.",
  "Editorial flash":
    "Light the scene with punchy direct editorial flash: crisp defined shadows behind the subject, slightly raised contrast, fashion-magazine energy.",
  "Overcast soft light":
    "Light the scene with overcast daylight: giant soft diffuse skylight, minimal shadows, muted gentle contrast, calm even tones.",
};

export const APERTURE_LANGUAGE: Record<string, string> = {
  "f/1.4 creamy depth":
    "Depth of field must look like f/1.4: razor-thin focus on the subject's nearest eye or key detail, everything else dissolving into creamy smooth bokeh, dreamy separation.",
  "f/2.0 soft subject separation":
    "Depth of field must look like f/2.0: subject sharply in focus, background clearly softened with smooth bokeh while keeping a hint of readable shape.",
  "f/2.8 professional portrait depth":
    "Depth of field must look like f/2.8: subject fully sharp, background softly blurred but with recognizable forms, classic professional portrait depth.",
  "f/4 balanced sharpness":
    "Depth of field must look like f/4: subject critically sharp, background gently softened yet readable, balanced separation between subject and scene.",
  "f/8 commercial clarity":
    "Depth of field must look like f/8: deep focus with the subject and background both crisp and detailed, commercial catalog clarity, no artificial blur.",
};

export const RETOUCH_LANGUAGE: Record<string, string> = {
  None: "Retouching: none. Keep the frame straight out of camera. Preserve every pore, texture, and natural imperfection untouched.",
  Natural:
    "Retouching: natural. Light cleanup only, remove temporary blemishes and distractions, keep fully real skin texture, pores, and material grain.",
  Polished:
    "Retouching: polished. Refined studio finish with evened tones, controlled highlights, tidy stray hairs, while skin and materials still look genuinely real.",
  Commercial:
    "Retouching: commercial campaign grade. Flawless professional finish, perfected tones and cleanup, yet skin texture and material realism must survive, never plastic.",
};

export function optionLanguage(kind: "lens" | "lighting" | "aperture" | "retouch", value: string) {
  const map =
    kind === "lens"
      ? LENS_LANGUAGE
      : kind === "lighting"
        ? LIGHTING_LANGUAGE
        : kind === "aperture"
          ? APERTURE_LANGUAGE
          : RETOUCH_LANGUAGE;
  return map[value] ?? "";
}

export const AUTO_OPTION = "Auto";

/** Auto in text-to-image mode: the photographer picks the best value and commits to it. */
const AUTO_LINES_T2I: Record<string, string> = {
  style:
    "Style: Auto. Photographer's choice: pick the single most flattering professional style treatment for this subject and commit to it fully in the final image.",
  lens:
    "Lens: Auto. Photographer's choice: pick the single most flattering professional lens for this subject and render its framing, perspective, and character unmistakably.",
  aperture:
    "Aperture: Auto. Photographer's choice: pick the most flattering professional depth of field for this subject and render it clearly and physically correctly.",
  lighting:
    "Lighting: Auto. Photographer's choice: pick the most flattering professional lighting setup for this subject and render its direction and quality clearly.",
  retouch:
    "Retouching: Auto. Photographer's choice: apply exactly the level of professional cleanup this shot needs while keeping skin and material texture fully real.",
};

/** Auto in image-to-image mode: preserve that aspect of the source photo exactly. */
const AUTO_LINES_I2I: Record<string, string> = {
  style:
    "Style: Auto. Preserve the source photo's natural character. Impose no new style treatment, only a clean professional finish of what is already there.",
  lens:
    "Lens: Auto. Keep the source photo's framing, perspective, and subject distance exactly as they are. Refine optical quality naturally, never reframe and never change perspective.",
  aperture:
    "Aperture: Auto. Keep the source photo's depth of field character exactly as it is. Do not add or remove background blur.",
  lighting:
    "Lighting: Auto. Keep the source photo's existing lighting direction, quality, and mood exactly. Only clean up exposure, dynamic range, and white balance. Never relight the scene, never move the light source, never warm, cool, darken, or brighten the subject's skin.",
  retouch:
    "Retouching: Auto. Minimal natural cleanup only. Remove obvious temporary distractions and keep skin and material texture fully real.",
};

/** One camera-plan bullet: hard requirement language, or mode-aware Auto language. */
export function optionLine(
  kind: "style" | "lens" | "aperture" | "lighting" | "retouch",
  value: string,
  hasSourceImage: boolean,
) {
  if (value === AUTO_OPTION) {
    return (hasSourceImage ? AUTO_LINES_I2I : AUTO_LINES_T2I)[kind]!;
  }
  if (kind === "style") return `Style: ${value}`;
  if (kind === "retouch") return optionLanguage("retouch", value) || `Retouch strength: ${value}`;
  const label = kind === "lens" ? "Lens" : kind === "aperture" ? "Aperture" : "Lighting";
  return `${label}: ${value}. ${optionLanguage(kind, value)}`;
}

export function buildEditPrompt(params: {
  variationPrompt: string;
  style: string;
  lens: string;
  aperture: string;
  lighting: string;
  colorGrade: string;
  retouchStrength: string;
  aspectRatio: string;
  userPrompt: string;
  shootDirection: string;
  referenceProvided: boolean;
  hasSourceImage: boolean;
  packageLines?: {
    style?: string | null;
    lens?: string | null;
    aperture?: string | null;
    lighting?: string | null;
    retouch?: string | null;
  } | null;
}) {
  const {
    variationPrompt,
    style,
    lens,
    aperture,
    lighting,
    colorGrade,
    retouchStrength,
    aspectRatio,
    userPrompt,
    shootDirection,
    referenceProvided,
    hasSourceImage,
    packageLines,
  } = params;

  const lightingLock =
    lighting === AUTO_OPTION && !packageLines?.lighting
      ? "\n- Keep the source lighting direction, quality, and overall mood exactly as they are: same key light position, same shadow behavior, same warmth. Improving exposure, dynamic range, and white balance is allowed; relighting the scene is not."
      : "";

  if (!hasSourceImage) {
    return dedent`
      Generate a high-end professional photograph captured by an expert photographer on a DSLR or mirrorless camera.

      Scene: ${userPrompt || shootDirection}
      Professional direction: ${shootDirection}
      Creative brief: ${variationPrompt}

      Camera and light plan. Every line below is a hard requirement and must be visibly rendered in the output:
      - ${packageLines?.style ?? optionLine("style", style, false)}
      - ${packageLines?.lens ?? optionLine("lens", lens, false)}
      - ${packageLines?.aperture ?? optionLine("aperture", aperture, false)}
      - ${packageLines?.lighting ?? optionLine("lighting", lighting, false)}
      - Color grade: ${colorGrade}
      - ${packageLines?.retouch ?? optionLine("retouch", retouchStrength, false)}
      - Aspect ratio: ${aspectRatio}

      Compose the scene from scratch so the lens framing, depth of field, and lighting above are unmistakable in the final image.

      Technical requirements:
      - Natural lens rendering, realistic depth of field, clean dynamic range
      - Professional highlight rolloff, natural shadow detail
      - Realistic skin and material texture, no plastic smoothing
      - Natural true-to-life color throughout, environment colors never oversaturated or artificially shifted
      - No painterly or CGI look
      - Keep the image photographic, premium, sharp, detailed, and realistic.
    `;
  }

  return dedent`
    Edit the uploaded source image. This is an image-to-image professional photography enhancement, not a subject replacement.

    Subject lock:
    Preserve the exact main subject from the source image. Preserve identity, face geometry, body proportions, pose, expression, age, skin tone, natural skin texture, pores, marks, hairline, hair shape, clothing, accessories, product shape, labels, logos, material, object proportions, and all defining details. Do not replace, beautify into a different person, reshape, restyle, or reinterpret the subject.

    ${
      referenceProvided
        ? "Reference use:\nThe second image provided is a style reference only. Use it only for lighting, lens feel, color grade, atmosphere, and professional photography direction. Do not copy its subject, face, body, product, or background objects."
        : ""
    }

    Photography transformation:
    Make the image look like a high-end professional DSLR or mirrorless photograph captured by an expert photographer.

    Camera and light plan. Every line below is a hard requirement and must be visibly rendered in the output:
    - ${packageLines?.style ?? optionLine("style", style, true)}
    - ${packageLines?.lens ?? optionLine("lens", lens, true)}
    - ${packageLines?.aperture ?? optionLine("aperture", aperture, true)}
    - ${packageLines?.lighting ?? optionLine("lighting", lighting, true)}
    - Color grade: ${colorGrade}
    - ${packageLines?.retouch ?? optionLine("retouch", retouchStrength, true)}
    - Aspect ratio: ${aspectRatio}

    Skin, color, and background lock. These rules override everything above except the subject lock:
    - Keep the subject's skin exactly as it is in the source: identical texture, pores, marks, moles, tone, and natural imperfections. Do not smooth, re-texture, brighten, or repaint skin unless the user direction below explicitly asks for skin changes. Retouching only removes distractions at the selected strength, it never changes the skin surface itself.
    - Keep every color natural and true to life. Subject tones and environment colors must read like an unedited professional photograph: no oversaturation, no artificial color shifts beyond the selected color grade.
    - Keep the original background as it is unless the user direction below explicitly asks to change it or the selected style clearly requires a different setting. You may reframe, recompose, change the crop, and naturally extend the existing background so the selected lens, depth of field, and aspect ratio are unmistakable, but do not replace the location, its objects, or the environment.${lightingLock}

    Framing fidelity. When the selected lens or aspect ratio changes how much of the scene is visible:
    - Wider framing, for example 24mm, 35mm, telephoto pullback, or a wider aspect ratio: keep the subject exactly as in the source and extend the frame outward by continuing the original environment precisely. Every newly revealed area must be a faithful continuation of the source location: same surfaces, same objects, same lighting direction, same colors, same perspective lines, rendered with full photographic detail. It must look like the photographer simply stepped back in the same spot. Never invent a different location, new landmarks, or generic filler scenery.
    - Tighter framing, for example 85mm, 105mm macro, or a tighter crop: move in on the subject within the original scene and re-render it at full micro-detail fidelity derived from the source: real skin pores, individual hair strands, fabric weave, material grain, true catchlights. Resolve and sharpen detail that exists in the source. Never invent features, marks, or textures the source does not show.
    - In both cases every selected technical setting must still be executed flawlessly: exact lens perspective and framing, exact depth of field, exact lighting behavior, physically correct shadows and reflections in the extended or magnified areas.

    User direction: ${userPrompt || "None provided"}
    Professional direction: ${shootDirection}
    Creative brief: ${variationPrompt}

    Technical requirements:
    - Maximum source fidelity
    - Natural lens rendering
    - Realistic depth of field
    - Clean dynamic range
    - Professional highlight rolloff
    - Natural shadow detail
    - Skin texture identical to the source
    - No plastic smoothing
    - Natural true-to-life colors, never oversaturated
    - No identity drift
    - No body reshaping
    - No object warping
    - No fake details
    - No painterly or CGI look
    - Keep the image photographic, premium, sharp, detailed, and realistic.

    Avoid strictly: ${NEGATIVE_PROMPT}
  `;
}
