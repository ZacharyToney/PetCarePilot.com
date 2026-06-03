import Link from 'next/link'
import { getSupabaseServer } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await getSupabaseServer()
  const { data: pets } = await supabase
    .from('pets')
    .select('id,name,species,breed')
    .order('created_at', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your pets</h1>
        <Link href="/pets/new" className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white">
          Add a pet
        </Link>
      </div>

      {pets?.length ? (
        <ul className="space-y-2">
          {pets.map((p) => (
            <li key={p.id}>
              <Link href={`/pets/${p.id}`} className="block rounded-lg border p-4 hover:bg-muted">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground"> · {p.breed ?? p.species}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No pets yet.{' '}
          <Link href="/pets/new" className="underline">
            Add your first pet
          </Link>{' '}
          to get started.
        </div>
      )}
    </div>
  )
}
