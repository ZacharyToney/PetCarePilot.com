import { getSupabaseServer } from '@/lib/supabase/server'
import { AccountActions } from '@/components/account-actions'

export default async function AccountPage() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles')
    .select('plan,subscription_status')
    .eq('id', user!.id)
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
      </div>

      <AccountActions />
    </div>
  )
}
