import { ORPCError } from "@orpc/server";

const buckets = new Map<string, number[]>();

/**
 * Simple in-memory sliding window rate limiter, per user per action.
 * MVP is free, so this guards the expensive generation endpoints against abuse.
 */
export function assertRateLimit(
  userId: string,
  action: string,
  limit: number,
  windowMs: number,
) {
  const key = `${action}:${userId}`;
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    throw new ORPCError("TOO_MANY_REQUESTS", {
      message: "Rate limit reached. Please wait a moment and try again.",
    });
  }
  hits.push(now);
  buckets.set(key, hits);
}
