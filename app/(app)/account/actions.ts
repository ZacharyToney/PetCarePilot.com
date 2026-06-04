'use server'

import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { stripe } from '@/lib/billing/stripe'

// Signs the current user out and returns them to the login page.
export async function signOut() {
  const supabase = await getSupabaseServer()
  await supabase.auth.signOut()
  redirect('/login')
}

// Permanently deletes the signed-in user: cancels Stripe subs, removes their pet photos,
// then deletes the auth user (FK `on delete cascade` wipes profiles/pets/events/memory).
export async function deleteAccount() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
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
    } catch {}
  }

  const admin = supabaseAdmin()

  // Best-effort: remove this user's pet photos (objects under {uid}/{petId}/...).
  try {
    const paths: string[] = []
    const { data: subfolders } = await admin.storage.from('pet-photos').list(user.id)
    for (const sub of subfolders ?? []) {
      const { data: files } = await admin.storage.from('pet-photos').list(`${user.id}/${sub.name}`)
      for (const f of files ?? []) paths.push(`${user.id}/${sub.name}/${f.name}`)
    }
    if (paths.length) await admin.storage.from('pet-photos').remove(paths)
  } catch {}

  await admin.auth.admin.deleteUser(user.id)
  await supabase.auth.signOut()
  redirect('/')
}
