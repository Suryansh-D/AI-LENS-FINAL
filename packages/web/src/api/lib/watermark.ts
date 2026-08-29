import sharp from "sharp";

/**
 * Applies the "AI. LENS" watermark: small premium mark, bottom right,
 * white at 55 percent opacity, scaled to the image size.
 */
export async function applyWatermark(input: Buffer): Promise<{
  buffer: Buffer;
  width: number;
  height: number;
}> {
  const img = sharp(input);
  const meta = await img.metadata();
  const width = meta.width ?? 1024;
  const height = meta.height ?? 1024;

  const fontSize = Math.max(16, Math.round(Math.min(width, height) * 0.028));
  const pad = Math.round(fontSize * 1.2);
  const text = "AI. LENS";

  const svg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <text x="${width - pad}" y="${height - pad}"
        font-family="Helvetica, Arial, sans-serif"
        font-size="${fontSize}"
        font-weight="600"
        letter-spacing="${(fontSize * 0.18).toFixed(1)}"
        fill="#FFFFFF" fill-opacity="0.55"
        text-anchor="end">${text}</text>
    </svg>`,
  );

  const buffer = await sharp(input)
    .composite([{ input: svg, top: 0, left: 0 }])
    .png()
    .toBuffer();

  return { buffer, width, height };
}

export async function imageDimensions(input: Buffer) {
  const meta = await sharp(input).metadata();
  return { width: meta.width ?? null, height: meta.height ?? null };
}

export async function convertImage(
  input: Buffer,
  format: "png" | "jpg" | "webp",
): Promise<{ buffer: Buffer; contentType: string }> {
  const img = sharp(input);
  if (format === "jpg") {
    return { buffer: await img.jpeg({ quality: 95 }).toBuffer(), contentType: "image/jpeg" };
  }
  if (format === "webp") {
    return { buffer: await img.webp({ quality: 95 }).toBuffer(), contentType: "image/webp" };
  }
  return { buffer: await img.png().toBuffer(), contentType: "image/png" };
}
