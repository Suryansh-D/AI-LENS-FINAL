import { db } from "./index";
import * as schema from "./schema";

const u = (id: string) =>
  `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

const PRESETS: Array<typeof schema.stylePresets.$inferInsert> = [
  {
    name: "Clean DSLR Portrait",
    category: "Portrait",
    description: "Natural professional portrait with true skin texture and gentle depth",
    promptFragment:
      "clean professional DSLR portrait, natural true-to-life skin texture, gentle background separation, accurate color, crisp focus on the eyes",
    lensDefault: "85mm portrait compression",
    lightingDefault: "Soft window light",
    colorGradeDefault: "neutral true-color grade with soft contrast",
  },
  {
    name: "Premium Studio Headshot",
    category: "Studio",
    description: "Corporate-grade headshot on a controlled studio backdrop",
    promptFragment:
      "premium studio headshot, seamless neutral backdrop, controlled softbox key with subtle fill, confident professional polish, sharp catchlights",
    lensDefault: "85mm portrait compression",
    lightingDefault: "Studio softbox",
    colorGradeDefault: "clean neutral grade with refined contrast",
  },
  {
    name: "Cinematic Golden Hour",
    category: "Cinematic",
    description: "Warm low sun, glow and atmosphere, filmic color",
    promptFragment:
      "cinematic golden hour photograph, warm low sun with soft rim light, gentle atmospheric haze, filmic color response, rich shadows",
    lensDefault: "50mm natural prime",
    lightingDefault: "Golden hour rim light",
    colorGradeDefault: "warm filmic grade, golden highlights, soft teal shadows",
  },
  {
    name: "Soft Window Light",
    category: "Portrait",
    description: "Quiet natural light portrait with soft falloff",
    promptFragment:
      "soft window light photograph, directional natural light with gentle falloff, quiet intimate mood, delicate shadow detail",
    lensDefault: "50mm natural prime",
    lightingDefault: "Soft window light",
    colorGradeDefault: "soft neutral grade with lifted shadows",
  },
  {
    name: "Fashion Editorial",
    category: "Fashion",
    description: "High-end magazine editorial energy and styling polish",
    promptFragment:
      "high fashion editorial photograph, bold confident composition, crisp styling detail, editorial flash polish, magazine-grade finish",
    lensDefault: "35mm environmental portrait",
    lightingDefault: "Editorial flash",
    colorGradeDefault: "punchy editorial grade with deep blacks",
  },
  {
    name: "Moody Low-Key Studio",
    category: "Studio",
    description: "Dramatic dark studio with sculpted light",
    promptFragment:
      "moody low-key studio photograph, deep black background, single sculpted key light, dramatic controlled shadows, refined highlight rolloff",
    lensDefault: "85mm portrait compression",
    lightingDefault: "Cinematic low-key",
    colorGradeDefault: "dark cinematic grade with controlled contrast",
  },
  {
    name: "Clean High-Key Studio",
    category: "Studio",
    description: "Bright airy studio look on white",
    promptFragment:
      "clean high-key studio photograph, bright white seamless background, even wraparound light, airy minimal commercial finish",
    lensDefault: "85mm portrait compression",
    lightingDefault: "Clean high-key",
    colorGradeDefault: "bright clean grade with soft contrast",
  },
  {
    name: "Luxury Product Shot",
    category: "Product",
    description: "Premium commercial product photography",
    promptFragment:
      "luxury commercial product photograph, precise softbox reflections, controlled speculars, premium surface detail, immaculate styling",
    lensDefault: "105mm macro detail",
    lightingDefault: "Product softbox",
    colorGradeDefault: "rich commercial grade with deep clean blacks",
  },
  {
    name: "Founder Portrait",
    category: "Corporate",
    description: "Modern tech founder portrait, approachable and sharp",
    promptFragment:
      "modern founder portrait, approachable confident presence, clean contemporary office or neutral backdrop, sharp professional finish",
    lensDefault: "50mm natural prime",
    lightingDefault: "Soft window light",
    colorGradeDefault: "modern neutral grade with subtle warmth",
  },
  {
    name: "Street Film Portrait",
    category: "Street",
    description: "Candid street energy with film character",
    promptFragment:
      "street film portrait, candid urban energy, 35mm film character with fine grain, honest natural tones, environmental context",
    lensDefault: "35mm environmental portrait",
    lightingDefault: "Natural outdoor shade",
    colorGradeDefault: "film emulation grade with muted saturation",
  },
  {
    name: "Magazine Cover Look",
    category: "Fashion",
    description: "Cover-ready polish with commanding presence",
    promptFragment:
      "magazine cover photograph, commanding centered presence, flawless commercial retouch, bold studio polish, cover-grade sharpness",
    lensDefault: "85mm portrait compression",
    lightingDefault: "Butterfly lighting",
    colorGradeDefault: "glossy editorial grade with clean skin tones",
  },
  {
    name: "Premium Food Photography",
    category: "Food",
    description: "Appetizing editorial food styling and light",
    promptFragment:
      "premium editorial food photograph, appetizing texture detail, styled composition, soft directional light with gentle speculars",
    lensDefault: "105mm macro detail",
    lightingDefault: "Soft window light",
    colorGradeDefault: "warm appetizing grade with rich texture",
  },
  {
    name: "Interior Magazine Shot",
    category: "Interior",
    description: "Architectural digest style interior",
    promptFragment:
      "interior design magazine photograph, balanced architectural composition, natural window light, true material tones, spacious calm",
    lensDefault: "24mm wide editorial",
    lightingDefault: "Overcast soft light",
    colorGradeDefault: "airy natural grade with true whites",
  },
  {
    name: "Automotive Commercial",
    category: "Automotive",
    description: "Dramatic commercial car photography",
    promptFragment:
      "commercial automotive photograph, dramatic reflections on paint, low wide stance, controlled studio or dusk environment, premium finish",
    lensDefault: "24mm wide editorial",
    lightingDefault: "Cinematic low-key",
    colorGradeDefault: "dark dramatic grade with crisp speculars",
  },
  {
    name: "Pet Studio Portrait",
    category: "Pet",
    description: "Charming studio pet portrait with crisp fur detail",
    promptFragment:
      "studio pet portrait, crisp fur texture detail, engaged expression, seamless backdrop, soft flattering key light",
    lensDefault: "70-200mm telephoto compression",
    lightingDefault: "Studio softbox",
    colorGradeDefault: "warm friendly grade with soft contrast",
  },
  {
    name: "Travel Editorial",
    category: "Travel",
    description: "Wanderlust editorial with place and atmosphere",
    promptFragment:
      "travel editorial photograph, strong sense of place, atmospheric natural light, layered composition, publication-grade finish",
    lensDefault: "35mm environmental portrait",
    lightingDefault: "Golden hour rim light",
    colorGradeDefault: "vibrant editorial grade with warm atmosphere",
  },
];

const REFERENCES: Array<typeof schema.referenceImages.$inferInsert> = [
  {
    title: "Natural light portrait",
    category: "Portrait",
    imageUrl: u("photo-1494790108377-be9c29b29330"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["portrait", "natural", "soft light"]),
    stylePrompt: "soft directional daylight portrait with gentle warmth and honest skin texture",
    lensHint: "85mm portrait compression",
    lightingHint: "Soft window light",
    colorGradeHint: "warm natural grade",
  },
  {
    title: "Dark studio headshot",
    category: "Studio",
    imageUrl: u("photo-1507003211169-0a1dd7228f2d"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["studio", "headshot", "low-key"]),
    stylePrompt: "sculpted single-key studio headshot on a deep neutral backdrop",
    lensHint: "85mm portrait compression",
    lightingHint: "Rembrandt lighting",
    colorGradeHint: "moody neutral grade",
  },
  {
    title: "Editorial fashion pose",
    category: "Fashion",
    imageUrl: u("photo-1509631179647-0177331693ae"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["fashion", "editorial", "bold"]),
    stylePrompt: "bold editorial fashion frame with confident styling and crisp flash polish",
    lensHint: "35mm environmental portrait",
    lightingHint: "Editorial flash",
    colorGradeHint: "punchy editorial grade",
  },
  {
    title: "Minimal product still",
    category: "Product",
    imageUrl: u("photo-1523275335684-37898b6baf30"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["product", "minimal", "commercial"]),
    stylePrompt: "clean commercial product still with precise softbox speculars",
    lensHint: "105mm macro detail",
    lightingHint: "Product softbox",
    colorGradeHint: "clean commercial grade",
  },
  {
    title: "Rustic food spread",
    category: "Food",
    imageUrl: u("photo-1504674900247-0877df9cc836"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["food", "editorial", "texture"]),
    stylePrompt: "editorial food photography with rich texture and soft side light",
    lensHint: "105mm macro detail",
    lightingHint: "Soft window light",
    colorGradeHint: "warm appetizing grade",
  },
  {
    title: "Calm modern interior",
    category: "Interior",
    imageUrl: u("photo-1586023492125-27b2c045efd7"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["interior", "magazine", "airy"]),
    stylePrompt: "airy interior magazine frame with balanced composition and true whites",
    lensHint: "24mm wide editorial",
    lightingHint: "Overcast soft light",
    colorGradeHint: "airy natural grade",
  },
  {
    title: "Dusk sports car",
    category: "Automotive",
    imageUrl: u("photo-1503376780353-7e6692767b70"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["automotive", "dusk", "dramatic"]),
    stylePrompt: "dramatic dusk automotive frame with glossy paint reflections",
    lensHint: "24mm wide editorial",
    lightingHint: "Cinematic low-key",
    colorGradeHint: "dark dramatic grade",
  },
  {
    title: "Happy studio dog",
    category: "Pet",
    imageUrl: u("photo-1543466835-00a7907e9de1"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["pet", "studio", "playful"]),
    stylePrompt: "charming pet portrait with crisp fur detail and soft key light",
    lensHint: "70-200mm telephoto compression",
    lightingHint: "Studio softbox",
    colorGradeHint: "warm friendly grade",
  },
  {
    title: "Alpine lake wanderer",
    category: "Travel",
    imageUrl: u("photo-1476514525535-07fb3b4ae5f1"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["travel", "editorial", "landscape"]),
    stylePrompt: "travel editorial with a strong sense of place and layered depth",
    lensHint: "35mm environmental portrait",
    lightingHint: "Golden hour rim light",
    colorGradeHint: "vibrant warm grade",
  },
  {
    title: "City crossing motion",
    category: "Street",
    imageUrl: u("photo-1449824913935-59a10b8d2000"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["street", "urban", "film"]),
    stylePrompt: "candid street frame with film character and honest muted tones",
    lensHint: "35mm environmental portrait",
    lightingHint: "Natural outdoor shade",
    colorGradeHint: "film emulation grade",
  },
  {
    title: "Neon cinematic mood",
    category: "Cinematic",
    imageUrl: u("photo-1485846234645-a62644f84728"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["cinematic", "moody", "atmosphere"]),
    stylePrompt: "cinematic atmosphere with rich shadows and filmic highlight rolloff",
    lensHint: "50mm natural prime",
    lightingHint: "Cinematic low-key",
    colorGradeHint: "filmic teal and warm grade",
  },
  {
    title: "Boardroom presence",
    category: "Corporate",
    imageUrl: u("photo-1560250097-0b93528c311a"),
    sourceUrl: "https://unsplash.com",
    sourceName: "Unsplash",
    tagsJson: JSON.stringify(["corporate", "executive", "clean"]),
    stylePrompt: "polished corporate portrait with clean modern backdrop and confident presence",
    lensHint: "85mm portrait compression",
    lightingHint: "Studio softbox",
    colorGradeHint: "modern neutral grade",
  },
];

async function seed() {
  const existingPresets = await db.select({ id: schema.stylePresets.id }).from(schema.stylePresets);
  if (existingPresets.length === 0) {
    await db.insert(schema.stylePresets).values(PRESETS);
    console.log(`Seeded ${PRESETS.length} style presets`);
  } else {
    console.log(`Style presets already seeded (${existingPresets.length})`);
  }

  const existingRefs = await db
    .select({ id: schema.referenceImages.id })
    .from(schema.referenceImages);
  if (existingRefs.length === 0) {
    await db.insert(schema.referenceImages).values(REFERENCES);
    console.log(`Seeded ${REFERENCES.length} curated references`);
  } else {
    console.log(`References already seeded (${existingRefs.length})`);
  }
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
