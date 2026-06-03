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
  if (e.subscription_status === 'active' && (e.plan === 'pro' || e.plan === 'family')) return true
  if (e.subscription_status === 'trialing' && e.trial_ends_at && new Date(e.trial_ends_at) > new Date())
    return true
  return false
}

export function canRunTriage(e: Entitlement, usedThisPeriod: number): TriageDecision {
  if (isPaid(e)) return { allowed: true }
  if (usedThisPeriod < FREE_TRIAGE_LIMIT) return { allowed: true }
  return { allowed: false, reason: 'limit' }
}

export function maxPets(plan: PlanTier): number {
  return plan === 'family' ? 10 : plan === 'pro' ? 3 : 1
}
