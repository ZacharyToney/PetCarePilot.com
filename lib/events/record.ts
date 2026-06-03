import { getSupabaseServer } from '@/lib/supabase/server'
import { writeMemory } from '@/lib/memory/store'
import type { Database, Json } from '@/lib/database.types'

type EventType = Database['public']['Enums']['event_type']
type Severity = Database['public']['Enums']['severity']

// Records a structured health event and (optionally) writes a one-line memory for it.
export async function recordHealthEvent(args: {
  petId: string
  type: EventType
  summary: string
  severity?: Severity
  payload?: Record<string, unknown>
  memoryNote?: string
}) {
  const supabase = await getSupabaseServer()
  const { data: event, error } = await supabase
    .from('health_events')
    .insert({
      pet_id: args.petId,
      type: args.type,
      summary: args.summary,
      severity: args.severity ?? null,
      payload: (args.payload ?? {}) as Json,
    })
    .select('id')
    .single()
  if (error) throw error
  if (args.memoryNote) await writeMemory(args.petId, args.memoryNote, event.id)
  return event.id
}
