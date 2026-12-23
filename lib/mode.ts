// Server-only settings. A key on its own must never turn on paid requests.
export function liveEnabled(): boolean {
  return process.env.MERIDIAN_LIVE === "1"
    && Boolean(process.env.ANTHROPIC_API_KEY?.trim())
    && Boolean(process.env.MERIDIAN_ACCESS_CODE?.trim())
    && Boolean(process.env.MERIDIAN_ACCESS_SECRET?.trim());
}
