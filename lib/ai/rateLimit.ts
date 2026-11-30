// Simple in-memory sliding-window rate limit per IP (SPEC §6: 20 requests / 10 minutes).
// Per server instance only — enough to stop accidental loops, not a security boundary.

export const RATE_LIMIT = 20;
export const RATE_WINDOW_MS = 10 * 60 * 1000;

const hits = new Map<string, number[]>();

export function checkRateLimit(key: string, now = Date.now()): { ok: true; remaining: number } | { ok: false; retryAfterSec: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(key, recent);
    return { ok: false, retryAfterSec: Math.ceil((recent[0] + RATE_WINDOW_MS - now) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep the map from growing without bound.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  return { ok: true, remaining: RATE_LIMIT - recent.length };
}

export function resetRateLimit() {
  hits.clear();
}
