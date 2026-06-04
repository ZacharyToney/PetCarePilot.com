import { NextResponse } from 'next/server'
import { upsertAttribution, fbcFromClick, gaClientId } from '@/lib/analytics/attribution'

// Public endpoint hit at email-submit (the user isn't signed in yet) to persist first-touch
// ad attribution keyed by email, so server-side conversions can attach it after the
// magic-link browser hop. Fire-and-forget: always returns { ok:true }, never blocks login.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const cap = (v: unknown, n = 600) => (typeof v === 'string' ? v.slice(0, n) : undefined)

export async function POST(req: Request) {
  // Only accept same-origin posts (cheap drive-by spam filter).
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ ok: true })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: true })
  }

  const email = cap(body.email, 200)?.trim().toLowerCase()
  if (!email || !EMAIL_RE.test(email)) return NextResponse.json({ ok: true })

  const fbc = fbcFromClick(cap(body.fbc), cap(body.fbclid))
  await upsertAttribution(email, {
    fbc,
    fbp: cap(body.fbp),
    fbclid: cap(body.fbclid),
    // Accept the raw _ga cookie and extract the GA4 client id server-side.
    ga_client_id: gaClientId(cap(body.ga, 200)),
    utm_source: cap(body.utm_source, 200),
    utm_medium: cap(body.utm_medium, 200),
    utm_campaign: cap(body.utm_campaign, 200),
    utm_content: cap(body.utm_content, 200),
    utm_term: cap(body.utm_term, 200),
    landing_url: cap(body.landing_url, 500),
  })

  return NextResponse.json({ ok: true })
}
