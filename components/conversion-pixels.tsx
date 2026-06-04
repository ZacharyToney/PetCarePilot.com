'use client'

import { useEffect, useRef } from 'react'
import { track } from '@/lib/analytics'
import { CURRENCY } from '@/lib/analytics/events'

type Props = {
  // SHA-256 hashed email for browser advanced matching (set once per session).
  hashedEmail?: string | null
  // Deduped browser events: each fires once per unique eventId, sharing the id with CAPI.
  startTrialEventId?: string | null
  startTrialValue?: number | null
  registrationEventId?: string | null
}

// Fires the browser-side conversion signals that must dedupe with server CAPI (via a
// shared eventId) and sets advanced-matching user data for logged-in sessions. Renders
// nothing. Each effect runs at most once per id (sessionStorage guard) so re-renders /
// back-navigation don't double-count.
export function ConversionPixels({ hashedEmail, startTrialEventId, startTrialValue, registrationEventId }: Props) {
  const didMatch = useRef(false)

  useEffect(() => {
    if (!hashedEmail || didMatch.current) return
    didMatch.current = true
    const w = window as unknown as {
      fbq?: (...a: unknown[]) => void
      ttq?: { identify?: (...a: unknown[]) => void }
    }
    try {
      w.fbq?.('set', 'userData', { em: hashedEmail })
    } catch {}
    try {
      w.ttq?.identify?.({ email: hashedEmail })
    } catch {}
  }, [hashedEmail])

  useEffect(() => {
    if (!startTrialEventId || !fireOnce(`st:${startTrialEventId}`)) return
    const params: Record<string, unknown> = { currency: CURRENCY }
    if (startTrialValue != null) params.value = startTrialValue
    track('start_trial', params, { eventId: startTrialEventId })
  }, [startTrialEventId, startTrialValue])

  useEffect(() => {
    if (!registrationEventId || !fireOnce(`reg:${registrationEventId}`)) return
    track('registration', {}, { eventId: registrationEventId })
  }, [registrationEventId])

  return null
}

// True the first time it's called for a given key in this browser session.
function fireOnce(key: string): boolean {
  try {
    const k = `pcp_fired_${key}`
    if (sessionStorage.getItem(k)) return false
    sessionStorage.setItem(k, '1')
    return true
  } catch {
    return true
  }
}
