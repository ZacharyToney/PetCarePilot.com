// AI SDK v6 resolves plain "provider/model" strings through the Vercel AI Gateway
// (uses AI_GATEWAY_API_KEY). One key, model fallbacks, usage tracking.
export const MODELS = {
  triage: 'anthropic/claude-sonnet-4-6', // strong + cost-effective for high-volume triage
  summary: 'anthropic/claude-haiku-4-5', // cheap rolling summaries
  embedding: 'openai/text-embedding-3-small', // 1536 dims — matches vector(1536)
} as const
