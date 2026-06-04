// Shared analytics event registry — imported by BOTH client (lib/analytics.ts,
// components/*) and server (CAPI, webhook). Keep it dependency-free: NO node imports,
// NO env reads, so it's safe in every runtime.

export const CURRENCY = 'USD'

// Subscription prices, used as conversion `value` for StartTrial/Subscribe/Purchase.
export const PLAN_VALUE: Record<string, number> = {
  monthly: 9.99,
  annual: 79,
}

export function planValue(interval: string | null | undefined): number {
  return interval && PLAN_VALUE[interval] != null ? PLAN_VALUE[interval] : PLAN_VALUE.monthly
}

// Maps our internal semantic event keys to each platform's event name. For Meta,
// `standard: true` => fbq('track', …) (a Meta standard event); `false` => fbq('trackCustom', …).
type MetaEvent = { name: string; standard: boolean }
type EventDef = { meta: MetaEvent; ga?: string }

export const EVENTS = {
  lead: { meta: { name: 'Lead', standard: true }, ga: 'generate_lead' },
  registration: { meta: { name: 'CompleteRegistration', standard: true }, ga: 'sign_up' },
  triage: { meta: { name: 'Triage', standard: false }, ga: 'triage_completed' },
  paywall_shown: { meta: { name: 'PaywallShown', standard: false }, ga: 'paywall_shown' },
  begin_checkout: { meta: { name: 'InitiateCheckout', standard: true }, ga: 'begin_checkout' },
  start_trial: { meta: { name: 'StartTrial', standard: true }, ga: 'start_trial' },
  subscribe: { meta: { name: 'Subscribe', standard: true }, ga: 'subscribe' },
  purchase: { meta: { name: 'Purchase', standard: true }, ga: 'purchase' },
} as const satisfies Record<string, EventDef>

export type EventKey = keyof typeof EVENTS
