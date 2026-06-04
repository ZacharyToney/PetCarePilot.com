import { describe, it, expect } from 'vitest'
import { canRunTriage, FREE_TRIAGE_LIMIT, maxPets, type Entitlement } from '@/lib/billing/entitlements'

const base: Entitlement = { plan: 'free', subscription_status: 'none', trial_ends_at: null }

describe('entitlements', () => {
  it('allows a free user under the limit', () => {
    expect(canRunTriage({ ...base }, 0).allowed).toBe(true)
  })

  it('blocks a free user at the limit', () => {
    const r = canRunTriage({ ...base }, FREE_TRIAGE_LIMIT)
    expect(r.allowed).toBe(false)
    expect(r.reason).toBe('limit')
  })

  it('allows an active pro regardless of count', () => {
    expect(
      canRunTriage({ plan: 'pro', subscription_status: 'active', trial_ends_at: null }, 999).allowed,
    ).toBe(true)
  })

  it('allows a pro user in the Stripe-managed trial (status trialing)', () => {
    expect(
      canRunTriage({ plan: 'pro', subscription_status: 'trialing', trial_ends_at: null }, 999).allowed,
    ).toBe(true)
  })

  it('allows a pro trial whose end date is in the future', () => {
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString()
    expect(
      canRunTriage({ plan: 'pro', subscription_status: 'trialing', trial_ends_at: future }, 999).allowed,
    ).toBe(true)
  })

  it('blocks a pro trial whose end date has already passed (missed-webhook backstop)', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString()
    expect(
      canRunTriage({ plan: 'pro', subscription_status: 'trialing', trial_ends_at: past }, 999).allowed,
    ).toBe(false)
  })

  it('blocks a canceled subscriber over the free limit', () => {
    expect(
      canRunTriage({ plan: 'free', subscription_status: 'canceled', trial_ends_at: null }, 5).allowed,
    ).toBe(false)
  })

  it('does not treat a plain trialing-without-plan as paid', () => {
    // Defensive: a `trialing` status must still have a pro/family plan to count as paid.
    expect(
      canRunTriage({ plan: 'free', subscription_status: 'trialing', trial_ends_at: null }, 5).allowed,
    ).toBe(false)
  })

  it('scales pet caps by plan', () => {
    expect(maxPets('free')).toBe(1)
    expect(maxPets('pro')).toBe(3)
    expect(maxPets('family')).toBe(10)
  })
})
