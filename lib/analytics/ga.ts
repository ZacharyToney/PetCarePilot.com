// Server-only. Mirrors conversions to GA4 via the Measurement Protocol — the reliable way
// to record sign_up / start_trial / purchase (with values) when the conversion happens
// server-side or across the magic-link browser hop. Env-gated + fully non-fatal.

type GaParams = Record<string, unknown>

export async function sendGaEvent(opts: {
  name: string
  clientId?: string | null
  userId?: string | null
  params?: GaParams
}): Promise<void> {
  const measurementId = process.env.NEXT_PUBLIC_GA_ID
  const apiSecret = process.env.GA_API_SECRET
  if (!measurementId || !apiSecret) return // inert until both are set

  try {
    // GA4 requires a non-empty client_id. Prefer the real _ga client id (captured at email
    // submit), fall back to the user id, then a random id so the conversion still counts.
    const clientId = opts.clientId || opts.userId || genId()

    const body = {
      client_id: clientId,
      ...(opts.userId ? { user_id: opts.userId } : {}),
      events: [
        {
          name: opts.name,
          params: {
            // engagement_time_msec + a session_id help the event surface in reports.
            engagement_time_msec: 1,
            ...opts.params,
          },
        },
      ],
    }

    const res = await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
        measurementId,
      )}&api_secret=${encodeURIComponent(apiSecret)}`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
    )
    // MP returns 204 on success and does NOT validate payloads in prod (use /debug/mp/collect
    // for validation). Only log transport-level failures.
    if (!res.ok) console.error(`[ga] ${opts.name} failed: ${res.status}`)
  } catch (err) {
    console.error(`[ga] ${opts.name} error:`, err)
  }
}

function genId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}
