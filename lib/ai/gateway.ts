// AI SDK v6 resolves plain "provider/model" strings through the Vercel AI Gateway
// (uses AI_GATEWAY_API_KEY). One key, model fallbacks, usage tracking.
export const MODELS = {
  // Haiku 4.5 is reliable through the gateway and capable for triage (deterministic emergency red-flag
  // rules are the safety backstop). Sonnet 4.6 returned GatewayInternalServerError in prod (2026-06-03);
  // revisit it as the primary once it stabilizes.
  triage: 'anthropic/claude-haiku-4-5',
  triageFallback: 'openai/gpt-4.1-mini', // different provider → resilience if Anthropic hiccups
  summary: 'anthropic/claude-haiku-4-5', // cheap rolling summaries
  embedding: 'openai/text-embedding-3-small', // 1536 dims — matches vector(1536)
} as const
