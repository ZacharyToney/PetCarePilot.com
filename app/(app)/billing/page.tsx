import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { BillingActions } from '@/components/billing-actions'

const PRO_FEATURES = [
  'Unlimited AI triage for every pet',
  'Full health history + per-pet memory',
  'Photo analysis',
  'Med & vaccine reminders',
  'Cancel anytime',
]

export default async function BillingPage() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('plan,subscription_status,trial_ends_at')
    .eq('id', user.id)
    .single()

  const active = profile?.subscription_status === 'active'
  const onTrial =
    profile?.subscription_status === 'trialing' &&
    profile.trial_ends_at &&
    new Date(profile.trial_ends_at) > new Date()
  const subscribed = active || !!onTrial
  const trialDaysLeft = onTrial
    ? Math.max(
        0,
        Math.ceil((new Date(profile!.trial_ends_at!).getTime() - new Date().getTime()) / 86_400_000),
      )
    : 0

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl tracking-tight">Billing</h1>

      <div className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4">
        <p className="text-sm" style={{ color: '#8A8275' }}>
          Current plan
        </p>
        {onTrial ? (
          <>
            <p className="text-lg font-medium" style={{ color: '#1F6F5C' }}>
              Pro · Free trial
            </p>
            <p className="text-sm" style={{ color: '#5C5448' }}>
              {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left · then $9.99/mo. Cancel anytime before{' '}
              {new Date(profile!.trial_ends_at!).toLocaleDateString()} and you won’t be charged.
            </p>
          </>
        ) : (
          <p className="text-lg font-medium capitalize">
            {profile?.plan} · {profile?.subscription_status}
          </p>
        )}
      </div>

      {!subscribed && (
        <section className="space-y-4 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-5">
          <div>
            <h2 className="font-display text-2xl">Try Pro free for 7 days</h2>
            <p className="text-sm" style={{ color: '#5C5448' }}>
              No charge today. We’ll remind you before your trial ends, and you can cancel anytime.
            </p>
          </div>
          <ul className="space-y-1 text-sm" style={{ color: '#5C5448' }}>
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span style={{ color: '#1F6F5C' }}>✓</span> {f}
              </li>
            ))}
          </ul>
          <BillingActions paid={false} />
          <p className="text-xs" style={{ color: '#A89F90' }}>
            🔒 Payments secured by Stripe. We never store your card details.
          </p>
        </section>
      )}

      {subscribed && (
        <section className="space-y-3 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-5">
          <p className="text-sm" style={{ color: '#5C5448' }}>
            Manage your plan, update your card, or cancel anytime.
          </p>
          <BillingActions paid />
        </section>
      )}
    </div>
  )
}
