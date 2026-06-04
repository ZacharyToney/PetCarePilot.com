export const FREE_TRIAGE_LIMIT = 1 // "first triage free" funnel

export type PlanTier = 'free' | 'pro' | 'family'
export type SubStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'none'

export interface Entitlement {
  plan: PlanTier
  subscription_status: SubStatus
  trial_ends_at: string | null
}

export interface TriageDecision {
  allowed: boolean
  reason?: 'limit'
}

function isPaid(e: Entitlement): boolean {
  // Stripe manages the trial (card captured at Checkout): `trialing` and `active` both grant access.
  // Trial-end / payment failure flips the status to past_due/canceled via the webhook.
  const entitled = e.subscription_status === 'active' || e.subscription_status === 'trialing'
  return entitled && (e.plan === 'pro' || e.plan === 'family')
}

export function canRunTriage(e: Entitlement, usedThisPeriod: number): TriageDecision {
  if (isPaid(e)) return { allowed: true }
  if (usedThisPeriod < FREE_TRIAGE_LIMIT) return { allowed: true }
  return { allowed: false, reason: 'limit' }
}

export function maxPets(plan: PlanTier): number {
  return plan === 'family' ? 10 : plan === 'pro' ? 3 : 1
}
