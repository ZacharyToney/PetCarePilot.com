'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabaseBrowser } from '@/lib/supabase/client'
import { Turnstile, turnstileEnabled, type TurnstileHandle } from '@/components/turnstile'
import { LogoMark } from '@/components/logo-mark'
import { track } from '@/lib/analytics'

const INK = '#15302B'
const TEAL = '#1F6F5C'

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined
  const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : undefined
}

// Persist ad/campaign attribution keyed by this email NOW, in the ad-click browser where the
// pixel cookies exist — because the magic link will be opened in a different browser that has
// none of them. Server-side conversions later match on the email. Fire-and-forget.
function captureAttribution(email: string) {
  try {
    const attr: Record<string, unknown> = {
      email,
      fbc: readCookie('_fbc'),
      fbp: readCookie('_fbp'),
      ga: readCookie('_ga'),
    }
    const raw = readCookie('pcp_attr')
    if (raw) {
      try {
        Object.assign(attr, JSON.parse(raw))
        attr.email = email // never let the cookie override the submitted email
      } catch {}
    }
    fetch('/api/attribution', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(attr),
      keepalive: true,
    }).catch(() => {})
  } catch {}
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [token, setToken] = useState<string | null>(null)
  const turnstile = useRef<TurnstileHandle>(null)

  // If already signed in, skip the form and go straight to the dashboard. Otherwise show
  // the form — and surface a friendly note if a failed/expired/cross-browser sign-in link
  // bounced here with ?error=link (read from the URL, not useSearchParams, to keep /login
  // statically rendered).
  useEffect(() => {
    const linkError = new URLSearchParams(window.location.search).get('error') === 'link'
    supabaseBrowser()
      .auth.getUser()
      .then(({ data }) => {
        if (data.user) {
          router.replace('/dashboard')
        } else {
          setChecking(false)
          if (linkError) {
            setError("That sign-in link didn't work — it may have expired or already been used. Enter your email and we'll send a fresh one.")
          }
        }
      })
  }, [router])

  async function send() {
    if (turnstileEnabled && !token) {
      setError('Please complete the verification below.')
      return
    }
    setLoading(true)
    setError(null)
    // Capture attribution before the magic-link browser hop loses the ad-click cookies.
    captureAttribution(email.trim().toLowerCase())
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        ...(token ? { captchaToken: token } : {}),
      },
    })
    setLoading(false)
    if (error) {
      setError(error.message)
      // Tokens are single-use — reset so the user can retry.
      turnstile.current?.reset()
      setToken(null)
    } else {
      setSent(true)
      // Top-of-funnel signal for Meta: an email was submitted to sign in / sign up.
      track('lead')
    }
  }

  if (checking) {
    return (
      <div className="grid min-h-dvh place-items-center" style={{ background: '#FAF6EE' }}>
        <p className="pcp-rise text-sm" style={{ color: '#8A8275' }}>
          Loading…
        </p>
      </div>
    )
  }

  return (
    <div className="grid min-h-dvh place-items-center px-6" style={{ background: '#FAF6EE', color: INK }}>
      <div className="pcp-rise w-full max-w-sm space-y-5">
        <Link href="/" className="flex items-center justify-center gap-2">
          <LogoMark className="h-9 w-9" />
          <span className="font-display text-xl font-semibold">PetCarePilot</span>
        </Link>

        <div className="rounded-3xl border p-6 shadow-sm" style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}>
          {sent ? (
            <div className="space-y-2 text-center">
              <p className="text-3xl">📬</p>
              <h1 className="font-display text-xl">Check your email</h1>
              <p className="text-sm" style={{ color: '#5C5448' }}>
                We sent a magic sign-in link to <strong>{email}</strong>. Tap it and you’re in.
              </p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl">Welcome back</h1>
              <p className="mb-4 mt-1 text-sm" style={{ color: '#5C5448' }}>
                Sign in to check on your pets — no password, we’ll email you a one-tap link.
              </p>
              <input
                type="email"
                className="w-full rounded-xl border px-3 py-2.5 outline-none focus:border-current"
                style={{ borderColor: '#E7DECE' }}
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && email && send()}
              />
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
              {turnstileEnabled && (
                <div className="mt-3 flex justify-center">
                  <Turnstile ref={turnstile} onToken={setToken} />
                </div>
              )}
              <button
                className="mt-3 w-full rounded-xl px-3 py-2.5 font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                style={{ background: TEAL }}
                onClick={send}
                disabled={!email || loading || (turnstileEnabled && !token)}
              >
                {loading ? 'Sending…' : 'Send magic link'}
              </button>
            </>
          )}
        </div>

        <p className="text-center text-xs" style={{ color: '#A89F90' }}>
          New here? The same link signs you up — your first check is free.
        </p>
      </div>
    </div>
  )
}
