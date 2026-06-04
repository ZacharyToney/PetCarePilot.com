import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { MedicalDisclaimer } from '@/components/medical-disclaimer'
import { PetMeds } from '@/components/pet-meds'

const SEVERITY_BADGE: Record<string, string> = {
  emergency: 'bg-red-100 text-red-800',
  vet_soon: 'bg-amber-100 text-amber-800',
  monitor: 'bg-blue-100 text-blue-800',
  info: 'bg-gray-100 text-gray-700',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{pet.name}</h1>
          <p className="text-sm text-muted-foreground">{pet.breed ?? pet.species}</p>
        </div>
        <Link
          href={`/pets/${pet.id}/triage`}
          className="rounded-full px-4 py-2 text-sm font-medium text-white"
          style={{ background: '#1F6F5C' }}
        >
          Ask about {pet.name}
        </Link>
      </div>

      {summary?.summary && (
        <section className="rounded-lg border bg-muted/40 p-4">
          <h2 className="mb-1 text-sm font-medium">Health summary</h2>
          <p className="text-sm text-muted-foreground">{summary.summary}</p>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Timeline</h2>
        {events?.length ? (
          <ul className="space-y-2">
            {events.map((e) => (
              <li key={e.id} className="flex items-start gap-3 rounded-lg border p-3">
                {e.severity && (
                  <span
                    className={`mt-0.5 rounded px-2 py-0.5 text-xs font-medium ${
                      SEVERITY_BADGE[e.severity] ?? ''
                    }`}
                  >
                    {e.severity.replace('_', ' ')}
                  </span>
                )}
                <div>
                  <p className="text-sm">{e.summary}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.occurred_at).toLocaleDateString()} · {e.type}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No history yet — ask your first question to start {pet.name}’s record.
          </p>
        )}
      </section>

      <PetMeds petId={pet.id} petName={pet.name} initial={meds ?? []} />

      <MedicalDisclaimer />
    </div>
  )
}
