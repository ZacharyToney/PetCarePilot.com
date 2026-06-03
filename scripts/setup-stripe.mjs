// One-off: creates the PetCarePilot Pro product + monthly/annual prices in the
// Stripe account tied to STRIPE_SECRET_KEY (read from .env.local). Prints the IDs.
import Stripe from 'stripe'
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    }),
)

const stripe = new Stripe(env.STRIPE_SECRET_KEY)

const product = await stripe.products.create({
  name: 'PetCarePilot Pro',
  description: 'Unlimited AI triage, multiple pets, full history, and reminders.',
})
const monthly = await stripe.prices.create({
  product: product.id,
  currency: 'usd',
  unit_amount: 999,
  recurring: { interval: 'month' },
})
const annual = await stripe.prices.create({
  product: product.id,
  currency: 'usd',
  unit_amount: 7900,
  recurring: { interval: 'year' },
})

console.log('PRODUCT=' + product.id)
console.log('STRIPE_PRICE_MONTHLY=' + monthly.id)
console.log('STRIPE_PRICE_ANNUAL=' + annual.id)
