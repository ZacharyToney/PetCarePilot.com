import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { getSupabaseServer } from '@/lib/supabase/server'

// Verifies a magic-link / email token via token_hash. Unlike the PKCE code flow
// (/auth/callback), this is verifier-less, so the link works even when opened in a
// DIFFERENT browser or device than the one that requested it — the common case for
// ad traffic (tap ad in an in-app browser, open the email in Safari/Chrome).
export async function GET(req: Request) {
  const url = new URL(req.url)
  const token_hash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const next = url.searchParams.get('next') ?? '/dashboard'

  if (token_hash && type) {
    const supabase = await getSupabaseServer()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) return NextResponse.redirect(new URL(next, req.url))
  }

  // Expired, already-used, or malformed link → send them back to sign in cleanly.
  return NextResponse.redirect(new URL('/login?error=link', req.url))
}
