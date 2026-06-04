import { generateObject } from 'ai'
import { z } from 'zod'
import { MODELS } from '@/lib/ai/gateway'
import type { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { runTriage, describeImages } from './triage'
import { companionName } from '@/lib/companion'
import { cleanProse } from '@/lib/text'

const Router = z.object({
  mode: z.enum(['chat', 'concern']),
  reply: z.string(),
})

export type ChatMsg = { role: string; content: string }
export type ChatTurn = { kind: 'chat'; reply: string } | { kind: 'triage'; result: TriageResult }

// Decides whether the owner's latest message is a new/changed health concern (→ full
// triage card) or conversational (→ a short, warm reply). A deterministic emergency
// phrase always escalates. A photo is analyzed first, then routed on what's actually
// visible (a healthy-looking pet with no concern stays conversational).
export async function runChatTurn(args: {
  petId: string
  petName: string
  history: ChatMsg[]
  message: string
  imageUrls?: string[]
}): Promise<ChatTurn> {
  const { petId, petName, history, message } = args
  const imageUrls = args.imageUrls ?? []

  if (detectEmergency(message).isEmergency) {
    return { kind: 'triage', result: await runTriage(petId, petName, message, imageUrls) }
  }

  const name = companionName(petId)
  // Look at the photos (if any) before routing, so the decision reflects what's visible.
  const photoObs = imageUrls.length ? await describeImages(imageUrls, petName) : null

  // A photo WAS attached but vision came back empty (transient gateway miss). Don't let the
  // model improvise here — it has wrongly replied "I'm not seeing a photo attached." Return a
  // deterministic, honest reply so we never deny a photo the owner actually sent.
  if (imageUrls.length && !photoObs) {
    return {
      kind: 'chat',
      reply: `I can see you sent a photo of ${petName}, but I'm having trouble getting a clear read on it right now. Could you try sending it again, ideally a clear, well lit shot?`,
    }
  }

  const { context } = await retrieveContext(petId, message)
  const convo = history
    .slice(-10)
    .map((m) => `${m.role === 'assistant' ? name : 'Owner'}: ${m.content}`)
    .join('\n')

  const system = `You are ${name}, ${petName}'s care companion, in an ongoing chat with the owner.

Decide what their latest message needs:
- mode "concern": they're raising a NEW or CHANGED health problem about ${petName} (a new symptom, something got worse, or a photo that actually shows something abnormal like a wound, rash, swelling, or limping). Leave reply empty.
- mode "chat": anything conversational, like a greeting, a thank you, small talk, a follow-up question about advice you already gave, OR a photo of a healthy-looking pet with no described problem. Write a short, warm reply (one to three sentences).

Base your decision on the CURRENT message and photo, not on past records. Do NOT assume a past issue is recurring unless the current message or photo shows it.

For chat replies:
- Talk like a real person texting a friend. Warm and brief. Mention ${petName} by name when it fits.
- If a photo was attached and ${petName} looks healthy, say so warmly (mention what looks good) and invite them to point out anything specific they're worried about.
- If the photo observations say the image is not a pet or not ${petName} (a person, a cartoon, an object, a screenshot), gently say it doesn't look like ${petName} and invite them to send a clear photo of ${petName}.
- If they ask how you are, answer warmly and turn it back to ${petName}.
- Never use em dashes or en dashes. No markdown. Never say "As an AI" or anything like it.
- You still never diagnose or recommend specific medications or doses. For those, point them to their vet.`

  // photoObs is non-null here (the empty-photo case short-circuited above).
  const photoBlock = photoObs
    ? `\n\nPHOTO OBSERVATIONS (from photos the owner just attached):\n${photoObs}`
    : ''
  const prompt = `${context}${photoBlock}\n\nRECENT CONVERSATION:\n${convo || '(none yet)'}\n\nLATEST OWNER MESSAGE:\n${message}`

  let routed: z.infer<typeof Router>
  try {
    routed = (await generateObject({ model: MODELS.triage, schema: Router, system, prompt })).object
  } catch {
    routed = (await generateObject({ model: MODELS.triageFallback, schema: Router, system, prompt })).object
  }

  if (routed.mode === 'concern') {
    // Reuse the photo description so we don't run vision twice.
    return { kind: 'triage', result: await runTriage(petId, petName, message, imageUrls, photoObs) }
  }

  const reply = cleanProse(routed.reply) || `I'm doing well, thanks for asking. How is ${petName} doing?`
  return { kind: 'chat', reply }
}
