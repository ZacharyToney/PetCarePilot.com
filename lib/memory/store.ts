import { getSupabaseServer } from '@/lib/supabase/server'
import { embedText } from '@/lib/ai/embeddings'

// Embeds a piece of text and stores it in this pet's isolated memory (namespaced by pet_id).
export async function writeMemory(petId: string, content: string, sourceEventId?: string) {
  const embedding = await embedText(content)
  const supabase = await getSupabaseServer()
  const { error } = await supabase.from('pet_memory').insert({
    pet_id: petId,
    content,
    // pgvector accepts its text literal form, which JSON.stringify(number[]) produces.
    embedding: JSON.stringify(embedding),
    source_event_id: sourceEventId ?? null,
  })
  if (error) throw error
}
