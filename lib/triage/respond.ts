import { generateObject } from 'ai'
import { z } from 'zod'
import { MODELS } from '@/lib/ai/gateway'
import type { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { runTriage } from './triage'
import { companionName } from '@/lib/companion'
import { cleanProse } from '@/lib/text'

const Router = z.object({
  mode: z.enum(['chat', 'concern']),
  reply: z.string(),
})

export type ChatMsg = { role: string; content: string }
export type ChatTurn = { kind: 'chat'; reply: string } | { kind: 'triage'; result: TriageResult }

// Decides whether the owner's latest message is a new/changed health concern (→ full
// triage card) or conversational (→ a short, warm reply). Photos and deterministic
// emergency phrases always escalate to a full assessment.
export async function runChatTurn(args: {
  petId: string
  petName: string
  history: ChatMsg[]
  message: string
  imageUrl?: string
}): Promise<ChatTurn> {
  const { petId, petName, history, message, imageUrl } = args

  if (detectEmergency(message).isEmergency || imageUrl) {
    return { kind: 'triage', result: await runTriage(petId, petName, message, imageUrl) }
  }

  const name = companionName(petId)
  const { context } = await retrieveContext(petId, message)
  const convo = history
    .slice(-10)
    .map((m) => `${m.role === 'assistant' ? name : 'Owner'}: ${m.content}`)
    .join('\n')

  const system = `You are ${name}, ${petName}'s care companion, in an ongoing chat with the owner.

Decide what their latest message needs:
- mode "concern": they're raising a NEW or CHANGED health problem about ${petName} (a new symptom, something got worse, or a fresh health question that needs a real assessment). Leave reply empty.
- mode "chat": anything conversational, like a greeting, a thank you, small talk, or a follow-up question about advice you already gave. Write a short, warm reply (one to three sentences).

For chat replies:
- Talk like a real person texting a friend. Warm and brief. Mention ${petName} by name when it fits.
- If they ask how you are, answer warmly and turn it back to ${petName}.
- Never use em dashes or en dashes. No markdown. Never say "As an AI" or anything like it.
- You still never diagnose or recommend specific medications or doses. For those, point them to their vet.`

  const prompt = `${context}\n\nRECENT CONVERSATION:\n${convo || '(none yet)'}\n\nLATEST OWNER MESSAGE:\n${message}`

  let routed: z.infer<typeof Router>
  try {
    routed = (await generateObject({ model: MODELS.triage, schema: Router, system, prompt })).object
  } catch {
    routed = (await generateObject({ model: MODELS.triageFallback, schema: Router, system, prompt })).object
  }

  if (routed.mode === 'concern') {
    return { kind: 'triage', result: await runTriage(petId, petName, message, imageUrl) }
  }

  const reply = cleanProse(routed.reply) || `I'm doing well, thanks for asking. How is ${petName} doing?`
  return { kind: 'chat', reply }
}
