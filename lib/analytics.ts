import { EVENTS, type EventKey } from './analytics/events'

type Params = Record<string, unknown>

// Fire a conversion/funnel event to whatever analytics + ad pixels are configured.
// Returns the event_id used so callers can thread the SAME id to the server-side
// Conversions API for browser↔server deduplication. Safe to call anywhere on the
// client; no-ops if a given pixel isn't loaded.
export function track(event: EventKey, params: Params = {}, opts: { eventId?: string } = {}): string {
  const eventId = opts.eventId ?? genId()
  if (typeof window === 'undefined') return eventId

  const def = EVENTS[event]
  const w = window as unknown as {
    gtag?: (...a: unknown[]) => void
    fbq?: (...a: unknown[]) => void
    ttq?: { track?: (...a: unknown[]) => void }
  }
  try {
    // serverGa events are sent to GA4 from the server (Measurement Protocol); firing gtag
    // here too would double-count them in GA, so skip the client gtag for those.
    const serverGa = 'serverGa' in def && def.serverGa
    if (!serverGa) w.gtag?.('event', def.ga ?? event, params)
  } catch {}
  try {
    // 4th arg { eventID } is what lets Meta dedupe this against the CAPI event.
    w.fbq?.(def.meta.standard ? 'track' : 'trackCustom', def.meta.name, params, { eventID: eventId })
  } catch {}
  try {
    w.ttq?.track?.(def.meta.name, params)
  } catch {}
  return eventId
}

function genId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}
