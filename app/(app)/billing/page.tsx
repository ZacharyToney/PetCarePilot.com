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

  const { data: profile } = await supabase
    .from('profiles')
    .select('plan,subscription_status,trial_ends_at')
    .eq('id', user!.id)
    .single()

  const paid = profile?.subscription_status === 'active'
  const onTrial =
    profile?.subscription_status === 'trialing' &&
    profile.trial_ends_at &&
    new Date(profile.trial_ends_at) > new Date()

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl tracking-tight">Billing</h1>

      <div className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4">
        <p className="text-sm" style={{ color: '#8A8275' }}>
          Current plan
        </p>
        <p className="text-lg font-medium capitalize">
          {profile?.plan} · {profile?.subscription_status}
        </p>
        {onTrial && (
          <p className="text-sm" style={{ color: '#5C5448' }}>
            Trial ends {new Date(profile!.trial_ends_at!).toLocaleDateString()}
          </p>
        )}
      </div>

      {!paid && (
        <section className="space-y-4 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-5">
          <h2 className="font-display text-xl">PetCarePilot Pro</h2>
          <ul className="space-y-1 text-sm" style={{ color: '#5C5448' }}>
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span style={{ color: '#1F6F5C' }}>✓</span> {f}
              </li>
            ))}
          </ul>
          <p className="text-sm" style={{ color: '#5C5448' }}>
            Start with a <strong>7-day free trial</strong> — your card isn’t charged until the trial ends,
            and you can cancel anytime.
          </p>
          <BillingActions paid={paid} />
          <p className="text-xs" style={{ color: '#A89F90' }}>
            🔒 Payments secured by Stripe. We never store your card details.
          </p>
        </section>
      )}

      {paid && <BillingActions paid={paid} />}
    </div>
  )
}
