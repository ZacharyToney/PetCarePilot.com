// Creates the Stripe webhook endpoint (test mode) for subscription events and writes
// STRIPE_WEBHOOK_SECRET into .env.local (without printing the secret).
// Run: node scripts/create-stripe-webhook.mjs
import Stripe from 'stripe'
import { readFileSync, writeFileSync } from 'node:fs'

const PROD_URL = 'https://pet-care-pilot-com.vercel.app'
const raw = readFileSync('.env.local', 'utf8')
const env = Object.fromEntries(
  raw
    .split('\n')
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    }),
)

const stripe = new Stripe(env.STRIPE_SECRET_KEY)

const endpoint = await stripe.webhookEndpoints.create({
  url: `${PROD_URL}/api/stripe/webhook`,
  enabled_events: [
    'checkout.session.completed',
    'customer.subscription.updated',
    'customer.subscription.deleted',
  ],
  description: 'PetCarePilot subscription sync',
})

// Persist the signing secret into .env.local (replace the empty placeholder line).
const updated = raw.replace(/^STRIPE_WEBHOOK_SECRET=.*$/m, `STRIPE_WEBHOOK_SECRET=${endpoint.secret}`)
writeFileSync('.env.local', updated)

console.log('Webhook endpoint created:')
console.log('  id:  ', endpoint.id)
console.log('  url: ', endpoint.url)
console.log('  events:', endpoint.enabled_events.join(', '))
console.log('STRIPE_WEBHOOK_SECRET written to .env.local (not printed).')
