import { getSupabaseServer } from '@/lib/supabase/server'
import { BillingActions } from '@/components/billing-actions'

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
      <h1 className="text-2xl font-semibold">Billing</h1>

      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Current plan</p>
        <p className="text-lg font-medium capitalize">
          {profile?.plan} · {profile?.subscription_status}
        </p>
        {onTrial && (
          <p className="text-sm text-muted-foreground">
            Trial ends {new Date(profile!.trial_ends_at!).toLocaleDateString()}
          </p>
        )}
      </div>

      {!paid && (
        <section className="space-y-3">
          <h2 className="font-medium">PetCarePilot Pro</h2>
          <p className="text-sm text-muted-foreground">
            Unlimited triage, multiple pets, full history, and reminders. Start with a{' '}
            <strong>7-day free trial</strong> — card required, cancel anytime before it ends and you
            won’t be charged.
          </p>
          <BillingActions paid={paid} />
        </section>
      )}

      {paid && <BillingActions paid={paid} />}
    </div>
  )
}
