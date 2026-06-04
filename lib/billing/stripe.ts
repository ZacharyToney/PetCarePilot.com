import Stripe from 'stripe'

// Lazily construct the Stripe client so importing this module never requires
// STRIPE_SECRET_KEY at build time (Next.js page-data collection evaluates route
// modules). Without this, any environment missing the key fails the BUILD, not
// just runtime — e.g. Preview deployments that only carry test keys in some scopes.
let _stripe: Stripe | null = null
function getStripe(): Stripe {
  if (!_stripe) _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
  return _stripe
}

export const stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    const client = getStripe()
    const value = Reflect.get(client as object, prop, receiver)
    return typeof value === 'function' ? value.bind(client) : value
  },
})

export const PRICES = {
  monthly: process.env.STRIPE_PRICE_MONTHLY!,
  annual: process.env.STRIPE_PRICE_ANNUAL!,
} as const

export type BillingInterval = keyof typeof PRICES
