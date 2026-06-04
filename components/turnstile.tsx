'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js'

// Whether Turnstile is configured. Components/forms can read this to decide
// whether a token is required before submitting.
export const turnstileEnabled = !!SITE_KEY

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
      theme?: 'auto' | 'light' | 'dark'
    },
  ) => string
  reset: (id?: string) => void
  remove: (id?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

export type TurnstileHandle = { reset: () => void }

function ensureScript(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return
    if (window.turnstile) return resolve()
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      // In case it already loaded between checks.
      if (window.turnstile) resolve()
      return
    }
    const s = document.createElement('script')
    s.src = SCRIPT_SRC
    s.async = true
    s.defer = true
    s.addEventListener('load', () => resolve(), { once: true })
    document.head.appendChild(s)
  })
}

/**
 * Cloudflare Turnstile widget. Renders nothing (and is effectively a no-op) when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is unset, so the app works before keys are provisioned.
 * Calls onToken(token) on success and onToken(null) on expiry/error.
 */
export const Turnstile = forwardRef<TurnstileHandle, { onToken: (t: string | null) => void; className?: string }>(
  function Turnstile({ onToken, className }, ref) {
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetId = useRef<string | null>(null)

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (window.turnstile && widgetId.current) {
          window.turnstile.reset(widgetId.current)
          onToken(null)
        }
      },
    }))

    useEffect(() => {
      if (!SITE_KEY) return
      let cancelled = false
      ensureScript().then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return
        if (widgetId.current) return // already rendered
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          callback: (token) => onToken(token),
          'expired-callback': () => onToken(null),
          'error-callback': () => onToken(null),
          theme: 'light',
        })
      })
      return () => {
        cancelled = true
        if (window.turnstile && widgetId.current) {
          window.turnstile.remove(widgetId.current)
          widgetId.current = null
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (!SITE_KEY) return null
    return <div ref={containerRef} className={className} />
  },
)
