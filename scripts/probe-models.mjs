// Probes which chat models the current AI Gateway tier allows (structured output).
// Run: node --env-file=.env.local scripts/probe-models.mjs
import { generateObject } from 'ai'
import { z } from 'zod'

const CANDIDATES = [
  'anthropic/claude-sonnet-4-6',
  'anthropic/claude-haiku-4-5',
  'openai/gpt-4o-mini',
  'openai/gpt-4.1-mini',
  'google/gemini-2.5-flash',
  'google/gemini-2.0-flash',
  'xai/grok-3-mini',
]
const schema = z.object({ severity: z.enum(['emergency', 'monitor', 'info']), headline: z.string() })

for (const model of CANDIDATES) {
  try {
    const { object } = await generateObject({
      model,
      schema,
      prompt: 'Dog limping mildly after a walk, eating normally. Classify severity briefly.',
    })
    console.log(`✓ ${model}  -> ${object.severity}`)
  } catch (e) {
    const msg = (e?.responseBody || e?.message || String(e)).slice(0, 80)
    console.log(`✗ ${model}  -> ${msg.replace(/\s+/g, ' ')}`)
  }
}
