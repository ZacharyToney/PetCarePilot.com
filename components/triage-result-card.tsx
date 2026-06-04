import type { TriageResult } from '@/lib/triage/schema'

const SEVERITY: Record<TriageResult['severity'], { label: string; cls: string }> = {
  emergency: { label: 'Emergency, go to a vet now', cls: 'bg-red-50 text-red-800 border-red-300' },
  vet_soon: { label: 'See a vet soon (24 to 48h)', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  monitor: { label: 'Monitor at home', cls: 'bg-blue-50 text-blue-800 border-blue-300' },
  info: { label: 'General guidance', cls: 'bg-stone-50 text-stone-700 border-stone-300' },
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="ml-4 list-disc text-sm">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  )
}

export function TriageResultCard({ result }: { result: TriageResult }) {
  const sev = SEVERITY[result.severity] ?? SEVERITY.info
  return (
    <div className={`space-y-3 rounded-2xl border p-4 ${sev.cls}`}>
      <span className="inline-block rounded-full border border-black/10 bg-white/60 px-3 py-1 text-xs font-semibold">
        {sev.label}
      </span>
      <h3 className="text-lg font-semibold leading-snug">{result.headline}</h3>
      <p className="text-sm">{result.reasoning}</p>
      <div className="space-y-3 rounded-xl bg-white/60 p-3">
        <List title="Home care" items={result.homeCare} />
        <List title="Watch for" items={result.watchFor} />
        <List title="Questions to ask your vet" items={result.vetQuestions} />
      </div>
    </div>
  )
}
