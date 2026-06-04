import type { SupabaseClient } from '@supabase/supabase-js'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { stripe } from '@/lib/billing/stripe'
import type { Database } from '@/lib/database.types'

// Server-only. The single source of truth for fully deleting a user + everything they own.
// IMPORTANT: pet photos MUST be removed via the Storage API (not a SQL delete, which orphans
// the underlying files) AND before deleting the auth user (Supabase errors if you delete a
// user who still owns Storage objects).

const BUCKET = 'pet-photos'
const PAGE = 100 // storage.list default/max page size
const REMOVE_BATCH = 1000 // storage.remove() limit per call

type Admin = SupabaseClient<Database>

// List every object key under a prefix, paging until a short page is returned.
async function listAll(admin: Admin, prefix: string): Promise<string[]> {
  const names: string[] = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await admin.storage.from(BUCKET).list(prefix, { limit: PAGE, offset })
    if (error || !data || data.length === 0) break
    for (const item of data) names.push(item.name)
    if (data.length < PAGE) break
  }
  return names
}

// Remove ALL of a user's pet photos (objects under {uid}/{petId}/...). Paginated so users
// with many pets/photos are fully cleaned. Returns the number of files removed.
export async function removeUserPhotos(admin: Admin, uid: string): Promise<number> {
  const paths: string[] = []
  const petFolders = await listAll(admin, uid)
  for (const pet of petFolders) {
    const files = await listAll(admin, `${uid}/${pet}`)
    for (const f of files) paths.push(`${uid}/${pet}/${f}`)
  }
  for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
    const { error } = await admin.storage.from(BUCKET).remove(paths.slice(i, i + REMOVE_BATCH))
    if (error) console.error('[purge-user] photo remove failed:', error.message)
  }
  return paths.length
}

// Fully delete a user: cancel Stripe subs, remove their photos (Storage API), then delete the
// auth user (FK `on delete cascade` wipes profiles/pets/triage_messages/health_events/memory).
export async function purgeUser(uid: string): Promise<void> {
  const admin = supabaseAdmin()

  const { data: profile } = await admin
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', uid)
    .single()

  if (profile?.stripe_customer_id) {
    try {
      const subs = await stripe.subscriptions.list({
        customer: profile.stripe_customer_id,
        status: 'all',
        limit: 20,
      })
      for (const s of subs.data) {
        if (s.status !== 'canceled') await stripe.subscriptions.cancel(s.id)
      }
    } catch (err) {
      console.error('[purge-user] stripe cancel failed:', err)
    }
  }

  try {
    await removeUserPhotos(admin, uid)
  } catch (err) {
    console.error('[purge-user] removeUserPhotos failed:', err)
  }

  await admin.auth.admin.deleteUser(uid)
}
