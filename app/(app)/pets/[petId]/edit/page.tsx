import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { PetForm } from '@/components/pet-form'

export default async function EditPetPage({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params
  const supabase = await getSupabaseServer()
  const { data: pet } = await supabase.from('pets').select('*').eq('id', petId).single()
  if (!pet) notFound()

  return (
    <PetForm
      petId={pet.id}
      initial={{
        name: pet.name,
        species: pet.species,
        sex: pet.sex ?? 'female',
        breed: pet.breed ?? '',
        birthdate: pet.birthdate ?? '',
        weight_kg: pet.weight_kg != null ? String(pet.weight_kg) : '',
        known_conditions: (pet.known_conditions ?? []).join(', '),
      }}
    />
  )
}
