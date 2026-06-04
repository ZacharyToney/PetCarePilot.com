import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'

// Exchanges the magic-link / OAuth code for a session, then redirects into the app.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await getSupabaseServer()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    // PKCE exchange fails if the link is opened in a different browser (the code
    // verifier lives in the original browser). Don't redirect into the app without a
    // session — bounce back to sign in with a friendly message instead of 500ing.
    if (error) return NextResponse.redirect(new URL('/login?error=link', req.url))
  } else {
    return NextResponse.redirect(new URL('/login?error=link', req.url))
  }
  return NextResponse.redirect(new URL(next, req.url))
}
