'use client'

import { useState, useTransition } from 'react'
import { deleteAccount } from '@/app/(app)/account/actions'

export function AccountActions() {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)

  async function portal() {
    const res = await fetch('/api/stripe/portal', { method: 'POST' })
    const d = (await res.json()) as { url?: string }
    if (d.url) window.location.href = d.url
    else alert('No subscription to manage yet — start your free trial from Billing.')
  }

  return (
    <div className="space-y-6">
      <button
        onClick={portal}
        className="rounded-full border px-4 py-2 text-sm font-medium"
        style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}
      >
        Manage subscription
      </button>

      <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
        <h3 className="text-sm font-medium text-red-800">Delete account</h3>
        <p className="mt-1 text-sm text-red-700">
          Permanently deletes your account, your pets, and all their history. This can’t be undone.
        </p>
        {confirming ? (
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={() => startTransition(() => deleteAccount())}
              disabled={pending}
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending ? 'Deleting…' : 'Yes, delete everything'}
            </button>
            <button onClick={() => setConfirming(false)} className="text-sm text-red-700 underline">
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="mt-3 rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700"
          >
            Delete my account
          </button>
        )}
      </div>
    </div>
  )
}
