import { generateObject, generateText } from 'ai'
import { MODELS } from '@/lib/ai/gateway'
import { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { recordHealthEvent } from '@/lib/events/record'
import { refreshPetSummary } from '@/lib/memory/summarize'
import { companionName } from '@/lib/companion'
import { cleanProse } from '@/lib/text'

// Fetch one image's bytes for inline use. We fetch ourselves (not via the gateway,
// which failed on Supabase URLs) and only accept model-supported types.
type ImagePart = { type: 'image'; image: Uint8Array; mediaType: string }
async function fetchImagePart(url: string): Promise<ImagePart | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const ct = res.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() || ''
    // Vision models only accept these. AVIF/HEIC, error pages, etc. are skipped
    // (the client converts uploads to JPEG, so this is a defensive backstop).
    const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!SUPPORTED.includes(ct)) {
      console.error('[triage] skipping unsupported image type:', ct || '(none)')
      return null
    }
    return { type: 'image', image: new Uint8Array(await res.arrayBuffer()), mediaType: ct }
  } catch (err) {
    const e = err as { name?: string; message?: string }
    console.error(`[triage] image fetch failed: ${e?.name ?? ''} ${e?.message ?? err}`)
    return null
  }
}

// Describe up to a few attached photos as plain text. Inline bytes keep the structured
// triage call text-only (vision + structured output together failed through the gateway).
// Returns null on any failure (degrade gracefully to a text-only triage).
export async function describeImages(imageUrls: string[], petName: string): Promise<string | null> {
  const parts = (await Promise.all(imageUrls.slice(0, 4).map(fetchImagePart))).filter(
    (p): p is ImagePart => p !== null,
  )
  if (!parts.length) return null
  try {
    const noun = parts.length > 1 ? 'these photos' : 'this photo'
    const { text } = await generateText({
      model: MODELS.triage,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Describe what you can see in ${noun} of ${petName} that could matter for a pet health check. Note anything visible such as skin, wounds, eyes, ears, gait or posture, swelling, lumps, stool, or discharge. Be factual and brief. If nothing health-relevant is visible, say so.`,
            },
            ...parts,
          ],
        },
      ],
    })
    return cleanProse(text)
  } catch (err) {
    const e = err as { name?: string; message?: string }
    console.error(`[triage] image description failed: ${e?.name ?? ''} ${e?.message ?? err}`)
    return null
  }
}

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

Base your assessment on the CURRENT message and photo. Use ${petName}'s profile and past records as background to personalize, but do not assume a past issue is recurring unless the current message or photo actually shows it. Write memoryNote as one short, factual sentence about today's concern for ${petName}'s long-term record.`
}

type Part = { type: 'text'; text: string }

export async function runTriage(
  petId: string,
  petName: string,
  message: string,
  imageUrls?: string[],
  photoObservations?: string | null,
): Promise<TriageResult> {
  const SYSTEM = buildSystem(companionName(petId), petName)
  const flag = detectEmergency(message)
  const { context } = await retrieveContext(petId, message)

  // Vision runs as a separate text-describe step; the structured call stays text-only.
  // Reuse a precomputed description (from the router) if provided to avoid a 2nd vision call.
  let desc = photoObservations
  if (desc === undefined && imageUrls && imageUrls.length) desc = await describeImages(imageUrls, petName)
  const photoNote = desc ? `\n\nPHOTO OBSERVATIONS (from photos the owner attached):\n${desc}` : ''

  const parts: Part[] = [{ type: 'text', text: `${context}${photoNote}\n\nOWNER MESSAGE:\n${message}` }]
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
    payload: { message, imageUrls: imageUrls ?? [], result },
    memoryNote: result.memoryNote,
  })
  await refreshPetSummary(petId)
  return result
}
