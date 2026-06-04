import crypto from 'node:crypto'
import { CURRENCY } from './events'

// Server-only. Sends conversions to Meta's Conversions API (CAPI) — the resilient,
// ad-blocker/ITP-proof half of conversion tracking. Env-gated and FULLY non-fatal:
// any failure is swallowed/logged so analytics never breaks a webhook or a render.

const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? 'v25.0'

// Meta requires email/external_id normalized (trim + lowercase) then SHA-256 hashed.
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex')
}

export type CapiEvent = {
  eventName: string
  eventId: string
  email?: string | null
  userId?: string | null
  value?: number | null
  currency?: string
  eventSourceUrl?: string | null
  clientIp?: string | null
  clientUserAgent?: string | null
  fbp?: string | null
  fbc?: string | null
}

export async function sendCapiEvent(e: CapiEvent): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!pixelId || !token) return // inert until both the pixel id and a CAPI token are set

  try {
    const userData: Record<string, unknown> = {}
    if (e.email) userData.em = [sha256(e.email)]
    if (e.userId) userData.external_id = [sha256(e.userId)]
    if (e.clientIp) userData.client_ip_address = e.clientIp // sent in the clear (per Meta)
    if (e.clientUserAgent) userData.client_user_agent = e.clientUserAgent
    if (e.fbp) userData.fbp = e.fbp
    if (e.fbc) userData.fbc = e.fbc

    const customData: Record<string, unknown> = {}
    if (e.value != null) {
      customData.value = e.value
      customData.currency = e.currency ?? CURRENCY
    }

    const body: Record<string, unknown> = {
      data: [
        {
          event_name: e.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: e.eventId, // must match the browser event's { eventID } to dedupe
          action_source: 'website',
          ...(e.eventSourceUrl ? { event_source_url: e.eventSourceUrl } : {}),
          user_data: userData,
          ...(Object.keys(customData).length ? { custom_data: customData } : {}),
        },
      ],
    }
    const testCode = process.env.META_CAPI_TEST_EVENT_CODE
    if (testCode) body.test_event_code = testCode

    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
    )
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error(`[capi] ${e.eventName} failed: ${res.status} ${text.slice(0, 300)}`)
    }
  } catch (err) {
    console.error(`[capi] ${e.eventName} error:`, err)
  }
}
