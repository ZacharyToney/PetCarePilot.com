import { getSupabaseServer } from '@/lib/supabase/server'
import { embedText } from '@/lib/ai/embeddings'

export interface PetProfile {
  name: string
  species: string
  breed: string | null
  sex: string | null
  neutered: boolean | null
  birthdate: string | null
  weight_kg: number | null
  known_conditions: string[]
}

export interface MemoryHit {
  content: string
  similarity: number
}

function ageString(birthdate: string | null): string {
  if (!birthdate) return 'unknown age'
  const years = (Date.now() - new Date(birthdate).getTime()) / (365.25 * 86_400_000)
  return years < 1 ? `${Math.round(years * 12)} months old` : `${years.toFixed(1)} years old`
}

// Pure: formats a pet's profile + summary + retrieved memories into a prompt context block.
export function assembleContext(pet: PetProfile, summary: string, memories: MemoryHit[]): string {
  const facts = [
    `Name: ${pet.name}`,
    `Species: ${pet.species}`,
    pet.breed ? `Breed: ${pet.breed}` : null,
    `Age: ${ageString(pet.birthdate)}`,
    pet.sex ? `Sex: ${pet.sex}${pet.neutered ? ' (neutered/spayed)' : ''}` : null,
    pet.weight_kg ? `Weight: ${pet.weight_kg} kg` : null,
    pet.known_conditions.length ? `Known conditions: ${pet.known_conditions.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  const mem = memories.length
    ? memories.map((m) => `- ${m.content}`).join('\n')
    : '(no specific past records retrieved)'

  return [
    `PET PROFILE:\n${facts}`,
    summary ? `HEALTH SUMMARY:\n${summary}` : null,
    `RELEVANT PAST RECORDS FOR ${pet.name.toUpperCase()}:\n${mem}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

// Retrieves the pet's profile, rolling summary, and top-k relevant memories for a query.
export async function retrieveContext(petId: string, query: string) {
  const supabase = await getSupabaseServer()
  const [{ data: pet }, { data: sum }] = await Promise.all([
    supabase
      .from('pets')
      .select('name,species,breed,sex,neutered,birthdate,weight_kg,known_conditions')
      .eq('id', petId)
      .single(),
    supabase.from('pet_summaries').select('summary').eq('pet_id', petId).maybeSingle(),
  ])

  if (!pet) throw new Error('pet not found')

  const embedding = await embedText(query)
  const { data: memories } = await supabase.rpc('match_pet_memories', {
    p_pet_id: petId,
    query_embedding: JSON.stringify(embedding),
    match_count: 6,
  })

  const hits: MemoryHit[] = (memories ?? []).map((m) => ({ content: m.content, similarity: m.similarity }))
  const context = assembleContext(pet as PetProfile, sum?.summary ?? '', hits)
  return { pet: pet as PetProfile, context }
}
