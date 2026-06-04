import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { AccountActions } from '@/components/account-actions'
import { signOut } from '@/app/(app)/account/actions'

export default async function AccountPage() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase
    .from('profiles')
    .select('plan,subscription_status')
    .eq('id', user.id)
    .single()

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl tracking-tight">Account</h1>

      <div className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4">
        <p className="text-sm" style={{ color: '#8A8275' }}>
          Signed in as
        </p>
        <p className="font-medium">{user?.email}</p>
        <p className="mt-2 text-sm capitalize" style={{ color: '#5C5448' }}>
          Plan: {profile?.plan} · {profile?.subscription_status}
        </p>
        <Link href="/billing" className="mt-2 inline-block text-sm font-medium hover:underline" style={{ color: '#1F6F5C' }}>
          Manage plan & billing →
        </Link>
      </div>

      <form action={signOut}>
        <button
          type="submit"
          className="rounded-full border px-4 py-2 text-sm font-medium"
          style={{ borderColor: '#E7DECE', background: '#FFFDF8', color: '#5C5448' }}
        >
          Sign out
        </button>
      </form>

      <AccountActions />
    </div>
  )
}
