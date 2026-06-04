// Reproduces the REAL triage generateObject call (full TriageResult schema) to surface the true error.
// Run: node --env-file=.env.local scripts/debug-triage.mjs
import { generateObject } from 'ai'
import { z } from 'zod'

const TriageResult = z.object({
  severity: z.enum(['emergency', 'vet_soon', 'monitor', 'info']),
  headline: z.string().min(1),
  reasoning: z.string().min(1),
  homeCare: z.array(z.string()),
  watchFor: z.array(z.string()),
  vetQuestions: z.array(z.string()),
  memoryNote: z.string().min(1),
})

const SYSTEM = `You are a careful veterinary triage assistant for the pet described below.
You provide GUIDANCE and EDUCATION, never a diagnosis, and you NEVER prescribe medications or doses.`

const MODELS = ['anthropic/claude-haiku-4-5', 'openai/gpt-4.1-mini']

for (const model of MODELS) {
  try {
    const { object } = await generateObject({
      model,
      schema: TriageResult,
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: 'PET: Bella, Labrador, 4yo.\nOWNER: She is limping on her back leg since this morning.' }],
        },
      ],
    })
    console.log(`✓ ${model}:`, object.severity, '-', object.headline)
  } catch (e) {
    console.log(`✗ ${model} FAILED:`)
    console.log('  name:', e?.name)
    console.log('  message:', (e?.message || '').slice(0, 300))
    if (e?.cause) console.log('  cause:', JSON.stringify(e.cause).slice(0, 400))
    if (e?.responseBody) console.log('  responseBody:', String(e.responseBody).slice(0, 400))
  }
}
