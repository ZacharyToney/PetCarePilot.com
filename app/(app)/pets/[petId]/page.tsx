import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { MedicalDisclaimer } from '@/components/medical-disclaimer'
import { PetMeds } from '@/components/pet-meds'
import { cleanProse } from '@/lib/text'
import { formatWeight } from '@/lib/units'

const SPECIES_EMOJI: Record<string, string> = {
  dog: '🐶',
  cat: '🐱',
  bird: '🐦',
  rabbit: '🐰',
  reptile: '🦎',
  other: '🐾',
}

const SEVERITY_DOT: Record<string, string> = {
  emergency: '#dc2626',
  vet_soon: '#d97706',
  monitor: '#2563eb',
  info: '#9ca3af',
}

function ageLabel(birthdate: string | null): string | null {
  if (!birthdate) return null
  const years = (Date.now() - new Date(birthdate).getTime()) / (365.25 * 86_400_000)
  if (years < 0) return null
  return years < 1 ? `${Math.max(1, Math.round(years * 12))} mo` : `${years.toFixed(years < 10 ? 1 : 0)} yr`
}

export default async function PetPage({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params
  const supabase = await getSupabaseServer()

  const { data: pet } = await supabase.from('pets').select('*').eq('id', petId).single()
  if (!pet) notFound()

  const [{ data: summary }, { data: events }, { data: meds }] = await Promise.all([
    supabase.from('pet_summaries').select('summary').eq('pet_id', petId).maybeSingle(),
    supabase
      .from('health_events')
      .select('id,type,summary,severity,occurred_at')
      .eq('pet_id', petId)
      .order('occurred_at', { ascending: false })
      .limit(50),
    supabase
      .from('pet_meds')
      .select('id,name,schedule,next_due_at')
      .eq('pet_id', petId)
      .eq('active', true)
      .order('next_due_at', { ascending: true, nullsFirst: false }),
  ])

  const checks = (events ?? []).filter((e) => e.type === 'triage').length
  const lastChecked = events?.[0]?.occurred_at
  const chips = [
    ageLabel(pet.birthdate),
    pet.weight_kg ? formatWeight(pet.weight_kg, pet.weight_unit) : null,
    pet.sex ? `${pet.sex}${pet.neutered ? ' · fixed' : ''}` : null,
    ...(pet.known_conditions ?? []),
  ].filter(Boolean) as string[]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-[#E7DECE] bg-[#FFFDF8] p-5">
        <div className="flex items-start gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F1E7D6] text-4xl">
            {SPECIES_EMOJI[pet.species] ?? '🐾'}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl tracking-tight">{pet.name}</h1>
            <p className="text-sm" style={{ color: '#8A8275' }}>
              {pet.breed ?? pet.species} ·{' '}
              <Link href={`/pets/${pet.id}/edit`} className="hover:underline">
                Edit
              </Link>
            </p>
            {chips.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {chips.map((c, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-[#F1E7D6] px-2.5 py-0.5 text-xs"
                    style={{ color: '#5C5448' }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs" style={{ color: '#8A8275' }}>
            {checks > 0 ? `${checks} check${checks > 1 ? 's' : ''}` : 'No checks yet'}
            {lastChecked ? ` · last ${new Date(lastChecked).toLocaleDateString()}` : ''}
          </p>
          <Link
            href={`/pets/${pet.id}/triage`}
            className="rounded-full px-5 py-2.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
            style={{ background: '#1F6F5C' }}
          >
            Ask about {pet.name}
          </Link>
        </div>
      </div>

      {summary?.summary && cleanProse(summary.summary) && (
        <section className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4">
          <h2 className="mb-1 text-sm font-medium">📋 Health summary</h2>
          <p className="text-sm leading-relaxed" style={{ color: '#5C5448' }}>
            {cleanProse(summary.summary)}
          </p>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Timeline</h2>
        {events?.length ? (
          <ul className="space-y-2">
            {events.map((e) => {
              const isCheck = e.type === 'triage'
              const inner = (
                <>
                  <span
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: e.severity ? SEVERITY_DOT[e.severity] : '#d6cdbd' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{e.summary}</p>
                    <p className="text-xs" style={{ color: '#8A8275' }}>
                      {new Date(e.occurred_at).toLocaleDateString()} ·{' '}
                      {e.severity ? e.severity.replace('_', ' ') : e.type}
                    </p>
                  </div>
                  {isCheck && (
                    <span className="mt-0.5 shrink-0 text-sm" style={{ color: '#8A8275' }} aria-hidden>
                      ›
                    </span>
                  )}
                </>
              )
              return (
                <li key={e.id}>
                  {isCheck ? (
                    <Link
                      href={`/pets/${pet.id}/checks/${e.id}`}
                      className="flex items-start gap-3 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-3 transition-colors hover:border-[#1F6F5C]"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-3 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-3">
                      {inner}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <div
            className="rounded-2xl border border-dashed border-[#E7DECE] p-6 text-center text-sm"
            style={{ color: '#5C5448' }}
          >
            No history yet. Ask your first question to start {pet.name}’s record.
          </div>
        )}
      </section>

      <PetMeds petId={pet.id} petName={pet.name} initial={meds ?? []} />

      <MedicalDisclaimer />
    </div>
  )
}
