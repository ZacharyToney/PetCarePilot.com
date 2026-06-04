// Admin: fully delete a user + everything they own — cancel Stripe subs, remove their pet
// photos via the Storage API (the ONLY way that frees the files; a raw dashboard/SQL delete
// orphans them, and Supabase refuses to delete a user who still owns Storage objects), then
// delete the auth user (FK cascade wipes profiles/pets/triage_messages/health_events/memory).
//
// Usage:
//   node scripts/delete-user.mjs --env .env.production <email|uuid>          # dry run (default)
//   node scripts/delete-user.mjs --env .env.production <email|uuid> --yes    # actually delete
//
// Mirrors lib/admin/purge-user.ts. Dry-run by default for safety.
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
let envPath = '.env.local'
let target = null
let confirm = false
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--env') envPath = args[++i]
  else if (a.startsWith('--env=')) envPath = a.slice('--env='.length)
  else if (a === '--yes') confirm = true
  else if (!a.startsWith('--')) target = a
}

if (!target) {
  console.error('Usage: node scripts/delete-user.mjs --env <file> <email|uuid> [--yes]')
  process.exit(1)
}

const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    }),
)

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE = env.SUPABASE_SERVICE_ROLE_KEY
if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error(`Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in ${envPath}`)
  process.exit(1)
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } })
const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null

const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target)

async function resolveUser() {
  if (isUuid) {
    const { data, error } = await admin.auth.admin.getUserById(target)
    if (error || !data?.user) return null
    return data.user
  }
  const wanted = target.trim().toLowerCase()
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    const match = data.users.find((u) => (u.email ?? '').toLowerCase() === wanted)
    if (match) return match
    if (data.users.length < 1000) break
  }
  return null
}

async function listAll(prefix) {
  const names = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await admin.storage.from('pet-photos').list(prefix, { limit: 100, offset })
    if (error || !data || data.length === 0) break
    for (const item of data) names.push(item.name)
    if (data.length < 100) break
  }
  return names
}

async function collectPhotoPaths(uid) {
  const paths = []
  for (const pet of await listAll(uid)) {
    for (const f of await listAll(`${uid}/${pet}`)) paths.push(`${uid}/${pet}/${f}`)
  }
  return paths
}

const user = await resolveUser()
if (!user) {
  console.error(`No user found for "${target}" in ${SUPABASE_URL}`)
  process.exit(1)
}

const photoPaths = await collectPhotoPaths(user.id)
const { data: profile } = await admin
  .from('profiles')
  .select('stripe_customer_id, plan, subscription_status')
  .eq('id', user.id)
  .single()

console.log(`Project:  ${SUPABASE_URL}`)
console.log(`User:     ${user.email}  (${user.id})`)
console.log(`Profile:  plan=${profile?.plan ?? '—'} status=${profile?.subscription_status ?? '—'} stripe=${profile?.stripe_customer_id ?? '—'}`)
console.log(`Photos:   ${photoPaths.length} file(s) to remove`)

if (!confirm) {
  console.log('\nDRY RUN — nothing deleted. Re-run with --yes to permanently delete this user + their data + photos.')
  process.exit(0)
}

// 1) Cancel Stripe subscriptions.
if (stripe && profile?.stripe_customer_id) {
  try {
    const subs = await stripe.subscriptions.list({ customer: profile.stripe_customer_id, status: 'all', limit: 20 })
    for (const s of subs.data) {
      if (s.status !== 'canceled') {
        await stripe.subscriptions.cancel(s.id)
        console.log(`Canceled subscription ${s.id}`)
      }
    }
  } catch (err) {
    console.error('Stripe cancel failed (continuing):', err?.message ?? err)
  }
}

// 2) Remove photos via the Storage API (frees the files), in batches of 1000.
for (let i = 0; i < photoPaths.length; i += 1000) {
  const { error } = await admin.storage.from('pet-photos').remove(photoPaths.slice(i, i + 1000))
  if (error) console.error('Photo remove failed (continuing):', error.message)
}
if (photoPaths.length) console.log(`Removed ${photoPaths.length} photo(s)`)

// 3) Delete the auth user (cascades the rest).
const { error: delErr } = await admin.auth.admin.deleteUser(user.id)
if (delErr) {
  console.error('deleteUser failed:', delErr.message)
  process.exit(1)
}
console.log(`Deleted user ${user.email} (${user.id}). Done.`)
