import Link from 'next/link'
import { getSupabaseServer } from '@/lib/supabase/server'

const SPECIES_EMOJI: Record<string, string> = {
  dog: '🐶',
  cat: '🐱',
  bird: '🐦',
  rabbit: '🐰',
  reptile: '🦎',
  other: '🐾',
}

export default async function DashboardPage() {
  const supabase = await getSupabaseServer()
  const { data: pets } = await supabase
    .from('pets')
    .select('id,name,species,breed')
    .order('created_at', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl tracking-tight">Your pets</h1>
          <p className="text-sm" style={{ color: '#5C5448' }}>
            Tap a pet to ask about their health — anytime.
          </p>
        </div>
        <Link
          href="/pets/new"
          className="rounded-full px-4 py-2 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
          style={{ background: '#1F6F5C' }}
        >
          + Add a pet
        </Link>
      </div>

      {pets?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {pets.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pets/${p.id}`}
                className="flex items-center gap-3 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4 transition-transform hover:-translate-y-0.5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1E7D6] text-2xl">
                  {SPECIES_EMOJI[p.species] ?? '🐾'}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="truncate text-sm" style={{ color: '#8A8275' }}>
                    {p.breed ?? p.species}
                  </p>
                </div>
                <span className="ml-auto text-lg" style={{ color: '#1F6F5C' }}>
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#E7DECE] bg-[#FFFDF8] p-10 text-center">
          <div className="mb-2 text-4xl">🐾</div>
          <h2 className="font-display text-xl">Add your first pet</h2>
          <p className="mx-auto mt-1 max-w-xs text-sm" style={{ color: '#5C5448' }}>
            Create a profile and PetCarePilot starts building a private health memory just for them.
          </p>
          <Link
            href="/pets/new"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-medium text-white"
            style={{ background: '#1F6F5C' }}
          >
            Add a pet
          </Link>
        </div>
      )}
    </div>
  )
}
