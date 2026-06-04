import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { TriageResultCard } from '@/components/triage-result-card'
import { MedicalDisclaimer } from '@/components/medical-disclaimer'
import type { TriageResult } from '@/lib/triage/schema'

const SEVERITY_LABEL: Record<string, string> = {
  emergency: 'Emergency, go to a vet now',
  vet_soon: 'See a vet soon (24 to 48h)',
  monitor: 'Monitor at home',
  info: 'General guidance',
}

export default async function CheckPage({
  params,
}: {
  params: Promise<{ petId: string; checkId: string }>
}) {
  const { petId, checkId } = await params
  const supabase = await getSupabaseServer()

  const { data: pet } = await supabase.from('pets').select('id,name').eq('id', petId).single()
  if (!pet) notFound()

  // RLS limits this to the owner's pets.
  const { data: ev } = await supabase
    .from('health_events')
    .select('id,type,summary,severity,occurred_at,payload')
    .eq('id', checkId)
    .eq('pet_id', petId)
    .single()
  if (!ev) notFound()

  const payload = (ev.payload ?? {}) as { message?: string; result?: TriageResult }
  const result = payload.result

  return (
    <div className="space-y-4">
      <div>
        <Link href={`/pets/${petId}`} className="text-sm hover:underline" style={{ color: '#8A8275' }}>
          ← {pet.name}
        </Link>
        <h1 className="font-display text-2xl">Check on {pet.name}</h1>
        <p className="text-xs" style={{ color: '#8A8275' }}>
          {new Date(ev.occurred_at).toLocaleString()}
        </p>
      </div>

      {payload.message && (
        <div
          className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm px-3 py-2 text-sm text-white"
          style={{ background: '#1F6F5C' }}
        >
          {payload.message}
        </div>
      )}

      {result ? (
        <TriageResultCard result={result} />
      ) : (
        <div className="space-y-2 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4">
          {ev.severity && (
            <span className="inline-block rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold">
              {SEVERITY_LABEL[ev.severity] ?? ev.severity}
            </span>
          )}
          <p className="text-sm" style={{ color: '#5C5448' }}>
            {ev.summary}
          </p>
        </div>
      )}

      <MedicalDisclaimer />
    </div>
  )
}
