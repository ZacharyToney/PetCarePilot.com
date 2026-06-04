'use client'

import { useState } from 'react'
import { track } from '@/lib/analytics'
import { planValue, CURRENCY } from '@/lib/analytics/events'

async function go(url: string, body?: object) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = (await res.json()) as { url?: string }
  if (data.url) window.location.href = data.url
}

function newEventId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined
  const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : undefined
}

export function BillingActions({ paid }: { paid: boolean }) {
  const [loading, setLoading] = useState(false)

  if (paid) {
    return (
      <button
        onClick={async () => {
          setLoading(true)
          await go('/api/stripe/portal')
        }}
        disabled={loading}
        className="rounded-full px-5 py-2.5 font-medium text-white disabled:opacity-50"
        style={{ background: '#1F6F5C' }}
      >
        {loading ? 'Opening…' : 'Manage subscription'}
      </button>
    )
  }

  return (
    <div className="space-y-3">
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium"
        style={{ background: '#EAF3EF', color: '#1F6F5C' }}
      >
        <span>🎉</span>
        <span>7 days free, $0 due today. Cancel anytime before it ends and you won’t be charged.</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { interval: 'monthly' as const, title: 'Monthly', price: '$9.99', per: '/mo' },
          { interval: 'annual' as const, title: 'Annual', price: '$79', per: '/yr', note: 'Save 34%' },
        ].map((p) => (
          <div
            key={p.interval}
            className="flex flex-col rounded-2xl border border-[#E7DECE] bg-white p-4"
          >
            <div className="flex items-baseline justify-between">
              <span className="font-medium">{p.title}</span>
              {p.note && (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">{p.note}</span>
              )}
            </div>
            <p className="mt-1 text-2xl font-semibold" style={{ color: '#1F6F5C' }}>
              $0 <span className="text-sm font-normal" style={{ color: '#8A8275' }}>for 7 days</span>
            </p>
            <p className="text-xs" style={{ color: '#8A8275' }}>
              then {p.price}
              {p.per}
            </p>
            <button
              onClick={async () => {
                setLoading(true)
                // Generate the StartTrial event id now and thread it through Stripe so the
                // post-checkout browser event and the webhook CAPI event share an id (dedupe).
                const trialEventId = newEventId()
                track('begin_checkout', { value: planValue(p.interval), currency: CURRENCY })
                await go('/api/stripe/checkout', {
                  interval: p.interval,
                  trialEventId,
                  fbp: readCookie('_fbp'),
                  fbc: readCookie('_fbc'),
                })
              }}
              disabled={loading}
              className="mt-3 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: '#1F6F5C' }}
            >
              {loading ? 'Starting…' : 'Start free trial'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
