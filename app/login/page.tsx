'use client'

import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function send() {
    setLoading(true)
    setError(null)
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setLoading(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold">Sign in to PetCarePilot</h1>
      {sent ? (
        <p className="text-muted-foreground">
          Check your email for a sign-in link.
        </p>
      ) : (
        <>
          <input
            type="email"
            className="w-full rounded-md border px-3 py-2"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && email && send()}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            className="w-full rounded-md bg-black px-3 py-2 text-white disabled:opacity-50"
            onClick={send}
            disabled={!email || loading}
          >
            {loading ? 'Sending…' : 'Send magic link'}
          </button>
        </>
      )}
    </div>
  )
}
