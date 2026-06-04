'use server'

import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { purgeUser } from '@/lib/admin/purge-user'

// Signs the current user out and returns them to the login page.
export async function signOut() {
  const supabase = await getSupabaseServer()
  await supabase.auth.signOut()
  redirect('/login')
}

// Permanently deletes the signed-in user: cancels Stripe subs, removes their pet photos
// (Storage API), then deletes the auth user (FK `on delete cascade` wipes the rest).
export async function deleteAccount() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  await purgeUser(user.id)
  await supabase.auth.signOut()
  redirect('/')
}
