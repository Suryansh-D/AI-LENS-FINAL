export type OptionItem = {
  value: string;
  label: string;
  hint: string;
  thumb?: string;
};

export type AspectOption = OptionItem & {
  ratio: number | null;
};

export const LENSES: OptionItem[] = [
  {
    value: "24mm wide editorial",
    label: "24mm wide",
    hint: "Shows the whole scene",
    thumb: "/thumbs/lens-24mm.webp",
  },
  {
    value: "35mm environmental portrait",
    label: "35mm story",
    hint: "Subject plus surroundings",
    thumb: "/thumbs/lens-35mm.webp",
  },
  {
    value: "50mm natural prime",
    label: "50mm natural",
    hint: "Sees like the human eye",
    thumb: "/thumbs/lens-50mm.webp",
  },
  {
    value: "85mm portrait compression",
    label: "85mm portrait",
    hint: "Tight frame, melted background",
    thumb: "/thumbs/lens-85mm.webp",
  },
  {
    value: "105mm macro detail",
    label: "105mm macro",
    hint: "Extreme close-up detail",
    thumb: "/thumbs/lens-105mm.webp",
  },
  {
    value: "70-200mm telephoto compression",
    label: "Telephoto",
    hint: "Shot from far, very flattering",
    thumb: "/thumbs/lens-70-200mm.webp",
  },
];

export const LIGHTING: OptionItem[] = [
  {
    value: "Soft window light",
    label: "Soft window",
    hint: "Gentle daylight from the side",
    thumb: "/thumbs/lighting-soft-window-light.webp",
  },
  {
    value: "Golden hour rim light",
    label: "Golden hour",
    hint: "Warm sunset glow on the edges",
    thumb: "/thumbs/lighting-golden-hour-rim-light.webp",
  },
  {
    value: "Studio softbox",
    label: "Studio softbox",
    hint: "Even, flattering studio light",
    thumb: "/thumbs/lighting-studio-softbox.webp",
  },
  {
    value: "Rembrandt lighting",
    label: "Rembrandt",
    hint: "Classic painterly shadow",
    thumb: "/thumbs/lighting-rembrandt-lighting.webp",
  },
  {
    value: "Butterfly lighting",
    label: "Butterfly",
    hint: "Glamour light from above",
    thumb: "/thumbs/lighting-butterfly-lighting.webp",
  },
  {
    value: "Cinematic low-key",
    label: "Low-key",
    hint: "Dark, dramatic shadows",
    thumb: "/thumbs/lighting-cinematic-low-key.webp",
  },
  {
    value: "Clean high-key",
    label: "High-key",
    hint: "Bright and airy, no shadows",
    thumb: "/thumbs/lighting-clean-high-key.webp",
  },
  {
    value: "Product softbox",
    label: "Product softbox",
    hint: "Crisp light made for products",
    thumb: "/thumbs/lighting-product-softbox.webp",
  },
  {
    value: "Natural outdoor shade",
    label: "Outdoor shade",
    hint: "Soft, even open-air light",
    thumb: "/thumbs/lighting-natural-outdoor-shade.webp",
  },
  {
    value: "Editorial flash",
    label: "Editorial flash",
    hint: "Punchy magazine flash look",
    thumb: "/thumbs/lighting-editorial-flash.webp",
  },
  {
    value: "Overcast soft light",
    label: "Overcast",
    hint: "Cloudy-day softness",
    thumb: "/thumbs/lighting-overcast-soft-light.webp",
  },
];

export const APERTURES: OptionItem[] = [
  {
    value: "f/1.4 creamy depth",
    label: "f/1.4",
    hint: "Dreamy blurred background",
    thumb: "/thumbs/aperture-f1-4.webp",
  },
  {
    value: "f/2.0 soft subject separation",
    label: "f/2.0",
    hint: "Soft blur, subject pops",
    thumb: "/thumbs/aperture-f2-0.webp",
  },
  {
    value: "f/2.8 professional portrait depth",
    label: "f/2.8",
    hint: "Classic portrait depth",
    thumb: "/thumbs/aperture-f2-8.webp",
  },
  {
    value: "f/4 balanced sharpness",
    label: "f/4",
    hint: "Balanced subject and scene",
    thumb: "/thumbs/aperture-f4.webp",
  },
  {
    value: "f/8 commercial clarity",
    label: "f/8",
    hint: "Everything sharp and clear",
    thumb: "/thumbs/aperture-f8.webp",
  },
];

export const RETOUCH: OptionItem[] = [
  { value: "None", label: "None", hint: "Straight from camera" },
  { value: "Natural", label: "Natural", hint: "Light cleanup, real skin" },
  { value: "Polished", label: "Polished", hint: "Refined studio finish" },
  { value: "Commercial", label: "Commercial", hint: "Full campaign retouch" },
];

export const ASPECT_RATIOS: AspectOption[] = [
  { value: "Original", label: "Original", hint: "Keep source shape", ratio: null },
  { value: "1:1 square", label: "Square", hint: "1:1 for feeds", ratio: 1 },
  { value: "4:5 Instagram portrait", label: "Instagram", hint: "4:5 portrait post", ratio: 4 / 5 },
  { value: "3:4 portrait", label: "Portrait", hint: "3:4 classic crop", ratio: 3 / 4 },
  { value: "2:3 vertical", label: "Vertical", hint: "2:3 print crop", ratio: 2 / 3 },
  { value: "9:16 story", label: "Story", hint: "9:16 full screen", ratio: 9 / 16 },
  { value: "16:9 landscape", label: "Landscape", hint: "16:9 wide frame", ratio: 16 / 9 },
  { value: "3:2 camera", label: "Camera", hint: "3:2 DSLR frame", ratio: 3 / 2 },
  { value: "LinkedIn profile", label: "LinkedIn", hint: "Profile photo crop", ratio: 1 },
  { value: "YouTube thumbnail", label: "YouTube", hint: "Thumbnail crop", ratio: 16 / 9 },
];

export const OUTPUT_SIZES: OptionItem[] = [
  { value: "Standard", label: "Standard", hint: "Fast, great for previews" },
  { value: "HD", label: "HD", hint: "Sharp for social posts" },
  { value: "2K", label: "2K", hint: "Large prints and banners" },
  { value: "4K", label: "4K", hint: "Maximum detail" },
];

export const PROGRESS_STEPS = [
  "Uploading image",
  "Analyzing image",
  "Building photo direction",
  "Generating 2 outputs",
  "Applying AI. LENS watermark",
  "Checking quality",
  "Ready",
];

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
