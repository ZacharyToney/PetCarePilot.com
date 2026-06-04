import { generateObject } from 'ai'
import { MODELS } from '@/lib/ai/gateway'
import { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { recordHealthEvent } from '@/lib/events/record'
import { refreshPetSummary } from '@/lib/memory/summarize'

const SYSTEM = `You are a careful veterinary triage assistant for the pet described below.
You provide GUIDANCE and EDUCATION, never a diagnosis, and you NEVER prescribe medications or doses.
Bias toward recommending a vet when uncertain. Use the pet's profile and past records to personalize your answer.
Severity meanings: emergency = go to an ER vet now; vet_soon = see a vet within 24-48h; monitor = watch at home; info = general guidance.
Write the memoryNote as one concise factual sentence (with today's concern) to save in this pet's long-term record.`

type Part = { type: 'text'; text: string } | { type: 'image'; image: URL }

export async function runTriage(
  petId: string,
  message: string,
  imageUrl?: string,
): Promise<TriageResult> {
  const flag = detectEmergency(message)
  const { context } = await retrieveContext(petId, message)

  const parts: Part[] = [{ type: 'text', text: `${context}\n\nOWNER MESSAGE:\n${message}` }]
  if (imageUrl) parts.push({ type: 'image', image: new URL(imageUrl) })
  if (flag.isEmergency) {
    parts.push({
      type: 'text',
      text: `SAFETY: deterministic red-flags matched (${flag.matched.join(', ')}). Unless clearly contradicted, set severity to "emergency".`,
    })
  }

  const messages = [{ role: 'user' as const, content: parts }]
  let object: TriageResult
  try {
    object = (await generateObject({ model: MODELS.triage, schema: TriageResult, system: SYSTEM, messages })).object
  } catch (err) {
    // Primary model hiccup (e.g. gateway/provider error) — retry once on a different provider.
    console.error('[triage] primary model failed, using fallback:', err)
    object = (await generateObject({ model: MODELS.triageFallback, schema: TriageResult, system: SYSTEM, messages })).object
  }

  // Deterministic safety override wins ties.
  const result: TriageResult =
    flag.isEmergency && object.severity !== 'emergency'
      ? { ...object, severity: 'emergency', headline: `Possible emergency — ${object.headline}` }
      : object

  await recordHealthEvent({
    petId,
    type: 'triage',
    summary: result.headline,
    severity: result.severity,
    payload: { message, imageUrl: imageUrl ?? null },
    memoryNote: result.memoryNote,
  })
  await refreshPetSummary(petId)
  return result
}
