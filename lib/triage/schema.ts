import { z } from 'zod'

export const TriageResult = z.object({
  severity: z.enum(['emergency', 'vet_soon', 'monitor', 'info']),
  headline: z.string().min(1),
  reasoning: z.string().min(1),
  homeCare: z.array(z.string()).default([]),
  watchFor: z.array(z.string()).default([]),
  vetQuestions: z.array(z.string()).default([]),
  // One concise sentence to persist into this pet's long-term memory.
  memoryNote: z.string().min(1),
})
export type TriageResult = z.infer<typeof TriageResult>
