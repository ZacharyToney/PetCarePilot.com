import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { PetForm } from '@/components/pet-form'
import { fromKg, type WeightUnit } from '@/lib/units'

export default async function EditPetPage({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params
  const supabase = await getSupabaseServer()
  const { data: pet } = await supabase.from('pets').select('*').eq('id', petId).single()
  if (!pet) notFound()

  const unit: WeightUnit = pet.weight_unit === 'lb' ? 'lb' : 'kg'

  return (
    <PetForm
      petId={pet.id}
      initial={{
        name: pet.name,
        species: pet.species,
        sex: pet.sex ?? 'female',
        breed: pet.breed ?? '',
        birthdate: pet.birthdate ?? '',
        weight: pet.weight_kg != null ? String(fromKg(pet.weight_kg, unit)) : '',
        weight_unit: unit,
        known_conditions: (pet.known_conditions ?? []).join(', '),
      }}
    />
  )
}
