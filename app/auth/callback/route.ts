import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'

// Exchanges the magic-link / OAuth code for a session, then redirects into the app.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await getSupabaseServer()
    await supabase.auth.exchangeCodeForSession(code)
  }
  return NextResponse.redirect(new URL(next, req.url))
}
