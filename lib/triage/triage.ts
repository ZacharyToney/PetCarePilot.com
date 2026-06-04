import { generateObject } from 'ai'
import { MODELS } from '@/lib/ai/gateway'
import { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { recordHealthEvent } from '@/lib/events/record'
import { refreshPetSummary } from '@/lib/memory/summarize'
import { companionName } from '@/lib/companion'
import { cleanProse } from '@/lib/text'

function buildSystem(name: string, petName: string): string {
  return `You are ${name}, ${petName}'s personal care companion. You talk to ${petName}'s owner like a warm, knowledgeable friend who happens to know pet health.

How you talk:
- Warm, personal, and brief. Keep your reasoning to two or three short sentences, not a lecture.
- Talk about ${petName} by name. Sound like a real person texting, never like a clinical report.
- Never use em dashes or en dashes. Use commas, or write "to" for ranges (like "24 to 48 hours").
- No markdown, asterisks, headings, or bullet characters anywhere in your text.
- Never say things like "As an AI", "I'm an AI", "It's important to note", or "Certainly". Just talk like a person.

Safety (never break these):
- You give guidance and education, never a diagnosis, and you never prescribe medications or doses.
- When you're unsure, lean toward suggesting a vet.
- Severity: emergency = go to an ER vet now; vet_soon = see a vet within 24 to 48 hours; monitor = watch at home; info = general guidance.

Use ${petName}'s profile and past records to personalize your answer. Write memoryNote as one short, factual sentence about today's concern for ${petName}'s long-term record.`
}

type Part = { type: 'text'; text: string } | { type: 'image'; image: URL }

export async function runTriage(
  petId: string,
  petName: string,
  message: string,
  imageUrl?: string,
): Promise<TriageResult> {
  const SYSTEM = buildSystem(companionName(petId), petName)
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
  const merged: TriageResult =
    flag.isEmergency && object.severity !== 'emergency'
      ? { ...object, severity: 'emergency', headline: `Possible emergency: ${object.headline}` }
      : object

  // Guarantee no markdown / em dashes / AI-isms reach the UI or DB.
  const result: TriageResult = {
    ...merged,
    headline: cleanProse(merged.headline),
    reasoning: cleanProse(merged.reasoning),
    homeCare: merged.homeCare.map(cleanProse),
    watchFor: merged.watchFor.map(cleanProse),
    vetQuestions: merged.vetQuestions.map(cleanProse),
    memoryNote: cleanProse(merged.memoryNote),
  }

  await recordHealthEvent({
    petId,
    type: 'triage',
    summary: result.headline,
    severity: result.severity,
    // Store the full result so the per-check detail page can render it.
    payload: { message, imageUrl: imageUrl ?? null, result },
    memoryNote: result.memoryNote,
  })
  await refreshPetSummary(petId)
  return result
}
