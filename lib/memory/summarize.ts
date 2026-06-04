import { generateText } from 'ai'
import { getSupabaseServer } from '@/lib/supabase/server'
import { MODELS } from '@/lib/ai/gateway'
import { cleanProse } from '@/lib/text'

// Rebuilds the rolling, compact health summary for a pet from its recent events.
export async function refreshPetSummary(petId: string) {
  const supabase = await getSupabaseServer()
  const { data: events } = await supabase
    .from('health_events')
    .select('type,summary,severity,occurred_at')
    .eq('pet_id', petId)
    .order('occurred_at', { ascending: false })
    .limit(40)

  const log = (events ?? [])
    .map((e) => `${e.occurred_at?.slice(0, 10)} [${e.type}] ${e.summary}`)
    .join('\n')

  const { text } = await generateText({
    model: MODELS.summary,
    prompt: `Write a short, friendly health summary for one pet, the way a caring owner would understand it.

Rules:
- One or two short sentences. No more.
- Plain prose only. No markdown, no headings, no asterisks, no hashes, no bullet points, no labels like "Current Issues:".
- Never use em dashes or en dashes.
- Note any chronic conditions and anything still unresolved. If nothing notable, just say the pet is doing well.

RECENT LOG:
${log}

Return only the summary text.`,
  })

  await supabase
    .from('pet_summaries')
    .upsert({ pet_id: petId, summary: cleanProse(text).slice(0, 600), updated_at: new Date().toISOString() })
}
