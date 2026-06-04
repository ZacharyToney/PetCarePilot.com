'use client'

import { useState } from 'react'
import { track } from '@/lib/analytics'

async function go(url: string, body?: object) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = (await res.json()) as { url?: string }
  if (data.url) window.location.href = data.url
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
        className="rounded-md bg-black px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {loading ? 'Opening…' : 'Manage subscription'}
      </button>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        { interval: 'monthly' as const, title: 'Monthly', price: '$9.99', per: '/mo' },
        { interval: 'annual' as const, title: 'Annual', price: '$79', per: '/yr', note: 'Save 34%' },
      ].map((p) => (
        <button
          key={p.interval}
          onClick={async () => {
            setLoading(true)
            track('begin_checkout', { interval: p.interval, value: p.interval === 'annual' ? 79 : 9.99 })
            await go('/api/stripe/checkout', { interval: p.interval })
          }}
          disabled={loading}
          className="rounded-lg border p-4 text-left hover:border-black disabled:opacity-50"
        >
          <div className="flex items-baseline justify-between">
            <span className="font-medium">{p.title}</span>
            {p.note && (
              <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">{p.note}</span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">7-day free trial, then</p>
          <div>
            <span className="text-2xl font-semibold">{p.price}</span>
            <span className="text-muted-foreground">{p.per}</span>
          </div>
        </button>
      ))}
    </div>
  )
}
