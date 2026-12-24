// A basic limit per visitor, to slow down anyone spending credit on a public link.
// Kept in memory: it resets when the server restarts, and each server instance counts alone.
const WINDOW_MS = 10 * 60 * 1000;
const seen = new Map<string, number[]>();

export function isRateLimited(request: Request, action: string, limit: number) {
  // The hosting service fills in this header with the visitor's address.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${action}:${ip}`;
  const now = Date.now();
  const recent = (seen.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  const limited = recent.length >= limit;
  if (!limited) recent.push(now);
  seen.set(key, recent);
  return limited;
}
