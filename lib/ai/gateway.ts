// AI SDK v6 resolves plain "provider/model" strings through the Vercel AI Gateway
// (uses AI_GATEWAY_API_KEY). One key, model fallbacks, usage tracking.
// Models route through the Vercel AI Gateway as plain provider/model strings, so swapping
// providers (Anthropic/OpenAI/Google/xAI/…) is a string change. Override per-environment via
// Vercel env vars (no redeploy needed for a value change) — embedding is fixed to keep the 1536-dim
// schema valid.
export const MODELS = {
  triage: process.env.TRIAGE_MODEL ?? 'anthropic/claude-haiku-4-5',
  triageFallback: process.env.TRIAGE_FALLBACK_MODEL ?? 'openai/gpt-4.1-mini',
  // Vision (photo-describe) step. Separate string so it can be swapped per-env if one
  // provider's vision endpoint gets flaky, without touching the structured triage model.
  vision: process.env.VISION_MODEL ?? 'anthropic/claude-haiku-4-5',
  visionFallback: process.env.VISION_FALLBACK_MODEL ?? 'openai/gpt-4.1-mini',
  summary: process.env.SUMMARY_MODEL ?? 'anthropic/claude-haiku-4-5',
  embedding: 'openai/text-embedding-3-small', // fixed: 1536 dims must match vector(1536)
} as const
