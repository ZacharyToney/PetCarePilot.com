// Live smoke test of the AI pipeline through the Vercel AI Gateway.
// Run: node --env-file=.env.local scripts/smoke-ai.mjs
import { embed, generateObject } from 'ai'
import { z } from 'zod'

const EMB = 'openai/text-embedding-3-small'
const TRIAGE = 'anthropic/claude-haiku-4-5'

console.log('1) embeddings…')
const { embedding } = await embed({ model: EMB, value: 'my dog is limping on her back leg' })
console.log('   embedding dims:', embedding.length, embedding.length === 1536 ? '✓ (matches vector(1536))' : '✗ DIM MISMATCH')

console.log('2) structured triage…')
const schema = z.object({
  severity: z.enum(['emergency', 'vet_soon', 'monitor', 'info']),
  headline: z.string(),
  reasoning: z.string(),
  memoryNote: z.string(),
})

const { object: monitor } = await generateObject({
  model: TRIAGE,
  schema,
  system: 'You are a careful veterinary triage assistant. Guidance only, never a diagnosis or prescription.',
  prompt:
    'PET: Bella, Labrador, 4yo, no prior joint issues.\nOWNER: She is limping on her back leg since this morning but eating normally.',
})
console.log('   monitor-case severity:', monitor.severity, '| headline:', monitor.headline)

const { object: emerg } = await generateObject({
  model: TRIAGE,
  schema,
  system: 'You are a careful veterinary triage assistant. Guidance only, never a diagnosis or prescription.',
  prompt: 'PET: Max, terrier, 3yo.\nOWNER: He ate a bunch of xylitol gum 20 minutes ago and is drooling.',
})
console.log('   toxin-case severity:', emerg.severity, '| headline:', emerg.headline)

console.log('\n✅ AI pipeline OK (gateway + embeddings + structured output).')
