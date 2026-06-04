'use client'

import { useRef, useState } from 'react'
import { Turnstile, turnstileEnabled, type TurnstileHandle } from '@/components/turnstile'

const TEAL = '#1F6F5C'
const inputCls = 'mt-1 w-full rounded-xl border px-3 py-2.5 outline-none focus:border-current'
const inputStyle = { borderColor: '#E7DECE', background: 'white' }

export function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '', company: '' })
  const [token, setToken] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const turnstile = useRef<TurnstileHandle>(null)

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function submit() {
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in your name, email, and message.')
      return
    }
    if (turnstileEnabled && !token) {
      setError('Please complete the verification below.')
      return
    }
    setStatus('sending')
    setError(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, token }),
      })
      if (res.ok) {
        setStatus('sent')
        return
      }
      const { error: err } = (await res.json().catch(() => ({}))) as { error?: string }
      setStatus('idle')
      turnstile.current?.reset()
      setToken(null)
      if (res.status === 429) setError('You’ve sent a few messages just now — please try again in a few minutes.')
      else if (err === 'captcha') setError('Verification failed — please try the checkbox again.')
      else if (err === 'invalid_email') setError('That email address doesn’t look right.')
      else setError('Something went wrong sending your message. Please try again.')
    } catch {
      setStatus('idle')
      setError('Network error — please try again.')
    }
  }

  if (status === 'sent') {
    return (
      <div className="rounded-3xl border p-6 text-center" style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}>
        <p className="text-3xl">✅</p>
        <h2 className="font-display mt-2 text-xl">Message sent</h2>
        <p className="mt-1 text-sm" style={{ color: '#5C5448' }}>
          Thanks for reaching out — we’ll get back to you at <strong>{form.email}</strong> soon.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 rounded-3xl border p-6" style={{ borderColor: '#E7DECE', background: '#FFFDF8' }}>
      <label className="block text-sm">
        <span style={{ color: '#5C5448' }}>Your name</span>
        <input className={inputCls} style={inputStyle} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Jane Doe" />
      </label>
      <label className="block text-sm">
        <span style={{ color: '#5C5448' }}>Email</span>
        <input
          type="email"
          className={inputCls}
          style={inputStyle}
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          placeholder="you@email.com"
        />
      </label>
      <label className="block text-sm">
        <span style={{ color: '#5C5448' }}>Message</span>
        <textarea
          className={inputCls}
          style={inputStyle}
          rows={5}
          value={form.message}
          onChange={(e) => set('message', e.target.value)}
          placeholder="How can we help?"
        />
      </label>

      {/* Honeypot — hidden from real users, catches bots. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
        value={form.company}
        onChange={(e) => set('company', e.target.value)}
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      {turnstileEnabled && <Turnstile ref={turnstile} onToken={setToken} />}

      <button
        onClick={submit}
        disabled={status === 'sending' || (turnstileEnabled && !token)}
        className="w-full rounded-full px-4 py-3 font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        style={{ background: TEAL }}
      >
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </div>
  )
}
