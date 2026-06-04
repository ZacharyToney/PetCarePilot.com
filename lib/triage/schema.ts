import { z } from 'zod'

// NOTE: every field is REQUIRED (no .default()/.optional()). OpenAI strict structured outputs
// reject schemas where any property is missing from `required`; required arrays (model returns [])
// keep both OpenAI and Anthropic happy and make the fallback model actually work.
export const TriageResult = z.object({
  severity: z.enum(['emergency', 'vet_soon', 'monitor', 'info']),
  headline: z.string().min(1),
  reasoning: z.string().min(1),
  homeCare: z.array(z.string()),
  watchFor: z.array(z.string()),
  vetQuestions: z.array(z.string()),
  // One concise sentence to persist into this pet's long-term memory.
  memoryNote: z.string().min(1),
})
export type TriageResult = z.infer<typeof TriageResult>
