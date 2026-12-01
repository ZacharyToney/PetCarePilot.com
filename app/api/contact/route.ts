import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmail, contactNotificationEmail } from '@/lib/email'

// Comma-separated list of inboxes that receive contact-form messages.
const CONTACT_TO = (process.env.CONTACT_TO ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true // not configured → skip (env-gated)
  if (!token) return false
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip) body.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    })
    const json = (await res.json()) as { success?: boolean }
    return !!json.success
  } catch {
    return false
  }
}

export async function POST(req: Request) {
  let payload: { name?: string; email?: string; message?: string; token?: string; company?: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  // Honeypot: bots fill hidden fields. Pretend success, drop silently.
  if (payload.company) return NextResponse.json({ ok: true })

  const name = (payload.name ?? '').trim()
  const email = (payload.email ?? '').trim().toLowerCase()
  const message = (payload.message ?? '').trim()

  if (!name || name.length > 120) return NextResponse.json({ error: 'invalid_name' }, { status: 400 })
  if (!EMAIL_RE.test(email) || email.length > 200)
    return NextResponse.json({ error: 'invalid_email' }, { status: 400 })
  if (!message || message.length > 5000)
    return NextResponse.json({ error: 'invalid_message' }, { status: 400 })

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null

  if (!(await verifyTurnstile(payload.token, ip)))
    return NextResponse.json({ error: 'captcha' }, { status: 400 })

  const admin = supabaseAdmin()

  // Light per-email cooldown: ≥3 messages in the last 5 minutes → slow down.
  const fiveMinAgo = new Date(Date.now() - 5 * 60_000).toISOString()
  const { count } = await admin
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('email', email)
    .gte('created_at', fiveMinAgo)
  if (count !== null && count >= 3)
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  // Attach the user id if they happen to be signed in (optional).
  let userId: string | null = null
  try {
    const supabase = await getSupabaseServer()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    userId = user?.id ?? null
  } catch {}

  const { error: insertError } = await admin.from('contact_messages').insert({
    name,
    email,
    message,
    user_id: userId,
    meta: ip ? { ip } : null,
  })
  if (insertError) {
    console.error('[contact] insert failed:', insertError)
    return NextResponse.json({ error: 'server_error' }, { status: 500 })
  }

  if (CONTACT_TO.length === 0) {
    console.warn('[contact] CONTACT_TO is not set; message stored but not emailed')
    return NextResponse.json({ ok: true })
  }

  await sendEmail({
    to: CONTACT_TO,
    replyTo: email,
    subject: `New contact message from ${name}`,
    html: contactNotificationEmail({ name, email, message }),
  })

  return NextResponse.json({ ok: true })
}
