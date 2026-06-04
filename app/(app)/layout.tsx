import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSupabaseServer } from '@/lib/supabase/server'
import { signOut } from '@/app/(app)/account/actions'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-dvh" style={{ background: '#FAF6EE', color: '#15302B' }}>
      <header className="border-b" style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between p-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-sm text-white"
              style={{ background: '#1F6F5C' }}
              aria-hidden
            >
              ⌖
            </span>
            <span className="font-display text-lg font-semibold">PetCarePilot</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm" style={{ color: '#5C5448' }}>
            <Link href="/dashboard" className="hover:opacity-70">
              Pets
            </Link>
            <Link href="/billing" className="hover:opacity-70">
              Billing
            </Link>
            <Link href="/account" className="hover:opacity-70">
              Account
            </Link>
            <form action={signOut}>
              <button type="submit" className="hover:opacity-70" style={{ color: '#8A8275' }}>
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4 sm:p-6">{children}</main>
    </div>
  )
}
