'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { TriageResult } from '@/lib/triage/schema'
import { MedicalDisclaimer } from '@/components/medical-disclaimer'
import { supabaseBrowser } from '@/lib/supabase/client'
import { track } from '@/lib/analytics'

type Msg = { role: string; content: string }

const FUN_FACTS = [
  'A dog’s sense of smell is up to 100,000× more sensitive than ours.',
  'Cats spend about 70% of their lives sleeping — up to 16 hours a day.',
  'A cat’s purr vibrates at a frequency that can help heal bones and tissue.',
  'Dogs’ nose prints are unique — like human fingerprints.',
  'A greyhound can hit 45 mph — faster than most horses over short distances.',
  'Rabbits can’t vomit, so a healthy gut is especially important for them.',
  'Cats can make over 100 different vocal sounds; dogs make about 10.',
  'A dog’s normal body temperature is 101–102.5°F — warmer than ours.',
  'Kittens and puppies dream — those twitches in sleep are real REM cycles.',
  'Most dogs can learn 165+ words, signs, and signals.',
]

const SEVERITY: Record<TriageResult['severity'], { label: string; cls: string }> = {
  emergency: { label: 'Emergency — go to a vet now', cls: 'bg-red-100 text-red-800 border-red-300' },
  vet_soon: { label: 'See a vet soon (24–48h)', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  monitor: { label: 'Monitor at home', cls: 'bg-blue-100 text-blue-800 border-blue-300' },
  info: { label: 'General guidance', cls: 'bg-gray-100 text-gray-700 border-gray-300' },
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <h4 className="text-sm font-medium">{title}</h4>
      <ul className="ml-4 list-disc text-sm text-muted-foreground">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  )
}

export function TriageChat({
  petId,
  petName,
  initialMessages,
}: {
  petId: string
  petName: string
  initialMessages: Msg[]
}) {
  const [history, setHistory] = useState<Msg[]>(initialMessages)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<TriageResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [paywall, setPaywall] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [factIndex, setFactIndex] = useState(() => Math.floor(Date.now() / 1000) % FUN_FACTS.length)

  // Rotate a fun fact every few seconds while the AI is thinking.
  useEffect(() => {
    if (!loading) return
    const id = setInterval(() => setFactIndex((i) => (i + 1) % FUN_FACTS.length), 3500)
    return () => clearInterval(id)
  }, [loading])

  async function uploadPhoto(): Promise<string | undefined> {
    if (!file) return undefined
    const sb = supabaseBrowser()
    const {
      data: { user },
    } = await sb.auth.getUser()
    if (!user) return undefined
    const safeName = file.name.replace(/[^\w.]/g, '_')
    const path = `${user.id}/${petId}/${crypto.randomUUID()}-${safeName}`
    const { error: upErr } = await sb.storage.from('pet-photos').upload(path, file)
    if (upErr) throw upErr
    const { data: signed } = await sb.storage.from('pet-photos').createSignedUrl(path, 600)
    return signed?.signedUrl
  }

  async function ask() {
    const message = input.trim()
    if (!message) return
    setLoading(true)
    setError(null)
    setPaywall(false)
    setResult(null)

    let imageUrl: string | undefined
    try {
      imageUrl = await uploadPhoto()
    } catch {
      setLoading(false)
      setError('Photo upload failed. Try a different image or ask without one.')
      return
    }

    setHistory((h) => [...h, { role: 'user', content: message }])
    setInput('')

    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ petId, message, imageUrl }),
    })
    setLoading(false)
    setFile(null)

    if (res.status === 402) {
      setPaywall(true)
      track('paywall_shown')
      return
    }
    if (res.status === 422) {
      setError(
        'That message or photo looks like it violates our guidelines. Please keep it about your pet’s health.',
      )
      return
    }
    if (res.status === 502) {
      setError('Our AI is briefly unavailable. Please try again in a moment.')
      return
    }
    if (!res.ok) {
      setError('Something went wrong. Please try again.')
      return
    }
    const data = (await res.json()) as TriageResult
    setResult(data)
    track('triage_completed', { severity: data.severity })
    setHistory((h) => [...h, { role: 'assistant', content: data.headline }])
  }

  return (
    <div className="space-y-4">
      <div>
        <Link href={`/pets/${petId}`} className="text-sm text-muted-foreground hover:underline">
          ← {petName}
        </Link>
        <h1 className="text-2xl font-semibold">Ask about {petName}</h1>
      </div>

      {history.length > 0 && (
        <div className="space-y-2">
          {history.map((m, i) => (
            <div
              key={i}
              className={`rounded-lg border p-3 text-sm ${
                m.role === 'user' ? 'bg-muted/40' : 'bg-background'
              }`}
            >
              <span className="mr-2 text-xs uppercase text-muted-foreground">
                {m.role === 'user' ? 'You' : 'PetCarePilot'}
              </span>
              {m.content}
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-5 text-center">
          <div className="pcp-float mx-auto mb-2 text-3xl">🐾</div>
          <p className="font-display text-lg text-[#15302B]">Checking on {petName}…</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[#5C5448]">
            <span className="font-medium text-[#1F6F5C]">Did you know?</span> {FUN_FACTS[factIndex]}
          </p>
          <div className="mt-3 flex justify-center gap-1 text-[#1F6F5C]">
            <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-current" />
          </div>
        </div>
      )}

      {result && (
        <div className={`space-y-3 rounded-lg border p-4 ${SEVERITY[result.severity].cls}`}>
          <span className="inline-block rounded-full border px-3 py-1 text-xs font-semibold">
            {SEVERITY[result.severity].label}
          </span>
          <h3 className="text-lg font-semibold">{result.headline}</h3>
          <p className="text-sm">{result.reasoning}</p>
          <div className="space-y-3 rounded-md bg-background/60 p-3">
            <List title="Home care" items={result.homeCare} />
            <List title="Watch for" items={result.watchFor} />
            <List title="Questions to ask your vet" items={result.vetQuestions} />
          </div>
        </div>
      )}

      {paywall && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-medium">You’ve used your free check.</p>
          <p className="text-muted-foreground">
            Start your <strong>7-day free trial</strong> to keep asking about {petName} — unlimited
            triage, full history, and reminders. Cancel anytime.
          </p>
          <Link
            href="/billing"
            className="mt-2 inline-block rounded-md bg-black px-3 py-2 text-white"
          >
            Start free trial
          </Link>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-2">
        <textarea
          className="w-full rounded-md border p-3 text-sm"
          rows={3}
          placeholder={`What's going on with ${petName}? e.g. "limping on her back leg since this morning"`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div className="flex items-center gap-3 text-sm">
          <label className="cursor-pointer rounded-md border px-3 py-2 hover:bg-muted">
            {file ? 'Change photo' : '📷 Add a photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          {file && (
            <span className="flex items-center gap-2 text-muted-foreground">
              {file.name.slice(0, 28)}
              <button onClick={() => setFile(null)} className="underline">
                remove
              </button>
            </span>
          )}
        </div>
        <button
          className="w-full rounded-md bg-black px-3 py-2 font-medium text-white disabled:opacity-50"
          onClick={ask}
          disabled={loading || !input.trim()}
        >
          {loading ? 'Thinking…' : 'Ask'}
        </button>
      </div>

      <MedicalDisclaimer />
    </div>
  )
}
