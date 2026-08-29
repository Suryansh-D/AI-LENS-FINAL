import { createGateway } from "ai";

/**
 * The AI SDK serializes file parts as { type: "file", data: { type: "data", data: "<base64>" } }
 * but the gateway's v3 schema expects data to be a plain base64 string or URL.
 * This fetch shim unwraps file part data before the request goes out.
 */
function unwrapFileParts(body: string): string {
  try {
    const parsed = JSON.parse(body) as { prompt?: unknown };
    if (Array.isArray(parsed?.prompt)) {
      for (const msg of parsed.prompt as Array<{ content?: unknown }>) {
        if (!Array.isArray(msg?.content)) continue;
        for (const part of msg.content as Array<{
          type?: string;
          data?: { type?: string; data?: unknown; url?: unknown } | string;
        }>) {
          if (part?.type === "file" && part.data && typeof part.data === "object") {
            const d = part.data;
            if (d.type === "data" && typeof d.data === "string") part.data = d.data;
            else if (d.type === "url" && typeof d.url === "string") part.data = d.url;
          }
        }
      }
    }
    return JSON.stringify(parsed);
  } catch {
    return body;
  }
}

/**
 * The reverse applies to responses: the gateway returns file parts with data as a
 * plain base64 string, but the SDK expects { type: "data", data } or { type: "url", url }.
 */
function wrapResponseFileParts(body: string): string {
  try {
    const parsed = JSON.parse(body) as { content?: unknown };
    if (Array.isArray(parsed?.content)) {
      for (const part of parsed.content as Array<{ type?: string; data?: unknown }>) {
        if (
          (part?.type === "file" || part?.type === "reasoning-file") &&
          typeof part.data === "string"
        ) {
          part.data = part.data.startsWith("http")
            ? { type: "url", url: part.data }
            : { type: "data", data: part.data };
        }
      }
    }
    return JSON.stringify(parsed);
  } catch {
    return body;
  }
}

/**
 * The gateway occasionally returns transient 5xx errors (Bad Gateway, upstream
 * overload). Retry those with backoff so one flaky hop never fails a shoot.
 */
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504, 529]);
const MAX_ATTEMPTS = 3;

async function fetchWithRetry(
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    if (attempt > 1) {
      await new Promise((r) => setTimeout(r, 600 * attempt + Math.floor(Math.random() * 400)));
    }
    try {
      const res = await fetch(input, init);
      if (!RETRYABLE_STATUS.has(res.status) || attempt === MAX_ATTEMPTS) return res;
      lastError = new Error(`AI gateway returned ${res.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === MAX_ATTEMPTS) throw err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI gateway request failed");
}

const patchedFetch: typeof fetch = async (input, init) => {
  if (init?.body && typeof init.body === "string") {
    init = { ...init, body: unwrapFileParts(init.body) };
  }
  const res = await fetchWithRetry(input, init);
  const contentType = res.headers.get("content-type") ?? "";
  if (res.ok && contentType.includes("application/json")) {
    const text = await res.text();
    return new Response(wrapResponseFileParts(text), {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  }
  return res;
};

export const gateway = createGateway({
  baseURL: process.env.AI_GATEWAY_BASE_URL,
  apiKey: process.env.AI_GATEWAY_API_KEY,
  fetch: patchedFetch,
});

export function aiConfigured() {
  return Boolean(process.env.AI_GATEWAY_BASE_URL && process.env.AI_GATEWAY_API_KEY);
}

/** Model names are configurable via env; never hardcoded in the UI. */
export const MODELS = {
  vision: process.env.AI_VISION_MODEL || "google/gemini-3-flash",
  text: process.env.AI_TEXT_MODEL || "anthropic/claude-sonnet-4.6",
  image: process.env.AI_IMAGE_MODEL || "google/gemini-3-pro-image",
  quality: process.env.AI_QUALITY_MODEL || "google/gemini-3-flash",
};
