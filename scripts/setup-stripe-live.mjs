// One-off LIVE cutover: reads .env.production, locates the live "PetCarePilot Pro"
// product's monthly + annual prices (creating them only if the "Copy to live mode"
// step didn't bring them over), creates the LIVE webhook at the real domain, and
// writes STRIPE_PRICE_MONTHLY / STRIPE_PRICE_ANNUAL / STRIPE_WEBHOOK_SECRET back
// into .env.production. The signing secret is written but never printed.
//
// Run:  node scripts/setup-stripe-live.mjs
import Stripe from 'stripe'
import { readFileSync, writeFileSync } from 'node:fs'

const ENV_PATH = '.env.production'
const PROD_URL = 'https://petcarepilot.com'
const PRODUCT_NAME = 'PetCarePilot Pro'

const raw = readFileSync(ENV_PATH, 'utf8')
const env = Object.fromEntries(
  raw
    .split('\n')
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    }),
)

const key = env.STRIPE_SECRET_KEY
if (!key || key.includes('PASTE_HERE')) {
  console.error('✋ Paste your live sk_live_… key into .env.production (STRIPE_SECRET_KEY) first.')
  process.exit(1)
}
if (!key.startsWith('sk_live_')) {
  console.error(`✋ Refusing to run: STRIPE_SECRET_KEY is not a live key (got "${key.slice(0, 8)}…"). This script is LIVE-only.`)
  process.exit(1)
}

const stripe = new Stripe(key)

// --- 1. Find (or create) the live Pro product + monthly/annual prices ---
const products = await stripe.products.list({ active: true, limit: 100 })
let product = products.data.find((p) => p.name === PRODUCT_NAME)

if (!product) {
  console.log(`No "${PRODUCT_NAME}" product found in live mode — creating it.`)
  product = await stripe.products.create({
    name: PRODUCT_NAME,
    description: 'Unlimited AI triage, multiple pets, full history, and reminders.',
  })
}

const prices = await stripe.prices.list({ product: product.id, active: true, limit: 100 })
const usdRecurring = (interval) =>
  prices.data.find(
    (p) => p.currency === 'usd' && p.recurring && p.recurring.interval === interval,
  )

let monthly = usdRecurring('month')
let annual = usdRecurring('year')

if (!monthly) {
  console.log('No live monthly price — creating $9.99/mo.')
  monthly = await stripe.prices.create({
    product: product.id,
    currency: 'usd',
    unit_amount: 999,
    recurring: { interval: 'month' },
  })
}
if (!annual) {
  console.log('No live annual price — creating $79/yr.')
  annual = await stripe.prices.create({
    product: product.id,
    currency: 'usd',
    unit_amount: 7900,
    recurring: { interval: 'year' },
  })
}

// --- 2. Create the live webhook endpoint (skip if one already points at prod) ---
const existing = await stripe.webhookEndpoints.list({ limit: 100 })
let endpoint = existing.data.find((e) => e.url === `${PROD_URL}/api/stripe/webhook`)
let webhookSecret = env.STRIPE_WEBHOOK_SECRET || ''

if (endpoint) {
  console.log(`Webhook already exists (${endpoint.id}) → ${endpoint.url}; keeping it.`)
  if (!webhookSecret) {
    console.log('  (secret not in .env.production — left as-is; copy it from the Stripe Dashboard if needed.)')
  }
} else {
  endpoint = await stripe.webhookEndpoints.create({
    url: `${PROD_URL}/api/stripe/webhook`,
    enabled_events: [
      'checkout.session.completed',
      'customer.subscription.updated',
      'customer.subscription.deleted',
    ],
    description: 'PetCarePilot subscription sync (live)',
  })
  webhookSecret = endpoint.secret
}

// --- 3. Write the resolved values back into .env.production ---
let updated = raw
const setVar = (name, value) => {
  if (!value) return
  const re = new RegExp(`^${name}=.*$`, 'm')
  updated = re.test(updated) ? updated.replace(re, `${name}=${value}`) : `${updated}\n${name}=${value}`
}
setVar('STRIPE_PRICE_MONTHLY', monthly.id)
setVar('STRIPE_PRICE_ANNUAL', annual.id)
setVar('STRIPE_WEBHOOK_SECRET', webhookSecret)
writeFileSync(ENV_PATH, updated)

// --- 4. Report (no secrets printed) ---
console.log('\n✅ Live Stripe wired up. Set these in Vercel → Production scope:')
console.log('  PRODUCT             =', product.id)
console.log('  STRIPE_PRICE_MONTHLY=', monthly.id)
console.log('  STRIPE_PRICE_ANNUAL =', annual.id)
console.log('  Webhook endpoint    =', endpoint.id, '→', endpoint.url)
console.log('\nSTRIPE_WEBHOOK_SECRET was written to .env.production (not printed).')
console.log('Now copy STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_PRICE_MONTHLY,')
console.log('STRIPE_PRICE_ANNUAL, STRIPE_WEBHOOK_SECRET from .env.production into Vercel Production, then redeploy.')
