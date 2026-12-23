/**
 * Best-effort, per-instance request ceiling for /api/research.
 *
 * State lives in module memory, so it resets on cold start and is not shared
 * across serverless instances. It blunts a runaway loop or a casual abuser; a
 * Vercel WAF rate-limit rule or a KV-backed counter is the durable version.
 */
const PER_IP_LIMIT = 20;
const PER_IP_WINDOW_MS = 60 * 60 * 1000;
const PER_INSTANCE_DAILY_LIMIT = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

const ipHits = new Map<string, number[]>();
let dayStart = Date.now();
let dayCount = 0;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Record one call and say whether it is within both ceilings. */
export function allowRequest(ip: string, now = Date.now()): boolean {
  if (now - dayStart >= DAY_MS) {
    dayStart = now;
    dayCount = 0;
  }
  if (dayCount >= PER_INSTANCE_DAILY_LIMIT) return false;

  const recent = (ipHits.get(ip) ?? []).filter((t) => now - t < PER_IP_WINDOW_MS);
  if (recent.length >= PER_IP_LIMIT) {
    ipHits.set(ip, recent);
    return false;
  }

  recent.push(now);
  ipHits.set(ip, recent);
  dayCount += 1;

  // Keep the map from growing without bound on a long-lived instance.
  if (ipHits.size > 5000) {
    for (const [key, hits] of ipHits) {
      if (hits.every((t) => now - t >= PER_IP_WINDOW_MS)) ipHits.delete(key);
    }
  }
  return true;
}
