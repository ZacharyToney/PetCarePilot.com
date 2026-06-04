import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LogoMark } from '@/components/logo-mark'
import { ConversionPixels } from '@/components/conversion-pixels'
import { getSupabaseServer } from '@/lib/supabase/server'
import { sha256 } from '@/lib/analytics/capi'
import { signOut } from '@/app/(app)/account/actions'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Browser advanced matching for every event from this logged-in session.
  const hashedEmail = user.email ? sha256(user.email) : null

  return (
    <div className="min-h-dvh" style={{ background: '#FAF6EE', color: '#15302B' }}>
      <header className="border-b" style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between p-4">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
            <LogoMark className="h-7 w-7" />
            <span className="hidden font-display text-lg font-semibold sm:inline">PetCarePilot</span>
          </Link>
          <nav className="flex items-center gap-3 whitespace-nowrap text-sm sm:gap-4" style={{ color: '#5C5448' }}>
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
      <ConversionPixels hashedEmail={hashedEmail} />
    </div>
  )
}
