type Params = Record<string, unknown>

// Fire a conversion/funnel event to whatever analytics + ad pixels are configured.
// Safe to call anywhere on the client; no-ops if a given pixel isn't loaded.
export function track(event: string, params: Params = {}) {
  if (typeof window === 'undefined') return
  const w = window as unknown as {
    gtag?: (...a: unknown[]) => void
    fbq?: (...a: unknown[]) => void
    ttq?: { track?: (...a: unknown[]) => void }
  }
  try {
    w.gtag?.('event', event, params)
  } catch {}
  try {
    w.fbq?.('trackCustom', event, params)
  } catch {}
  try {
    w.ttq?.track?.(event, params)
  } catch {}
}
