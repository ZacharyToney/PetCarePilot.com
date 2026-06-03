import { generateText } from 'ai'
import { getSupabaseServer } from '@/lib/supabase/server'
import { MODELS } from '@/lib/ai/gateway'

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
    prompt: `You maintain a concise health summary for one pet. Update it from the recent log below.
Keep it under 120 words, factual, noting chronic conditions and any unresolved issues.

RECENT LOG:
${log}

Return only the updated summary.`,
  })

  await supabase
    .from('pet_summaries')
    .upsert({ pet_id: petId, summary: text.trim(), updated_at: new Date().toISOString() })
}
