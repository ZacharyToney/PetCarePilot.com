'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { TriageResult } from '@/lib/triage/schema'
import { MedicalDisclaimer } from '@/components/medical-disclaimer'
import { TriageResultCard } from '@/components/triage-result-card'
import { supabaseBrowser } from '@/lib/supabase/client'
import { track } from '@/lib/analytics'
import { companionName } from '@/lib/companion'

type Msg = {
  role: string
  content: string
  data?: TriageResult | null
  imageUrls?: string[]
  createdAt?: string
}
type Pick = { file: File; url: string }

const MAX_PHOTOS = 4
const QUICK_STARTS = ['Limping', 'Not eating', 'Vomiting', 'Lethargic', 'Skin or rash', 'Diarrhea']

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

// Convert any browser-decodable image to a downscaled JPEG so the vision model
// (which rejects AVIF/HEIC) always gets a supported, reasonably sized format.
async function toJpeg(file: File, maxDim = 1280, quality = 0.85): Promise<Blob> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(new Error('read failed'))
    r.readAsDataURL(file)
  })
  const img: HTMLImageElement = await new Promise((resolve, reject) => {
    const im = new Image()
    im.onload = () => resolve(im)
    im.onerror = () => reject(new Error('decode failed'))
    im.src = dataUrl
  })
  let width = img.width
  let height = img.height
  const longest = Math.max(width, height)
  if (longest > maxDim) {
    const s = maxDim / longest
    width = Math.round(width * s)
    height = Math.round(height * s)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas context')
  ctx.drawImage(img, 0, 0, width, height)
  return await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', quality)
  })
}

function Avatar({ label, bg }: { label: string; bg: string }) {
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
      style={{ background: bg }}
      aria-hidden
    >
      {label.slice(0, 1).toUpperCase()}
    </span>
  )
}

function Photos({ urls, onImgLoad }: { urls: string[]; onImgLoad?: () => void }) {
  if (!urls.length) return null
  return (
    <div className={`mb-1 grid gap-1 ${urls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {urls.map((u, j) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={j} src={u} alt="" loading="lazy" onLoad={onImgLoad} className="max-h-44 w-full rounded-lg object-cover" />
      ))}
    </div>
  )
}

export function TriageChat({
  petId,
  petName,
  initialMessages,
  hasMoreInitial = false,
  userInitial = 'You',
}: {
  petId: string
  petName: string
  initialMessages: Msg[]
  hasMoreInitial?: boolean
  userInitial?: string
}) {
  const [history, setHistory] = useState<Msg[]>(initialMessages)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [paywall, setPaywall] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [files, setFiles] = useState<Pick[]>([])
  const [hasMore, setHasMore] = useState(hasMoreInitial)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [factIndex, setFactIndex] = useState(() => Math.floor(Date.now() / 1000) % FUN_FACTS.length)
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickBottom = useRef(true)
  const didInitialScroll = useRef(false)
  const name = companionName(petId)

  function scrollToBottom() {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }

  // Land on the newest message when the chat first opens with history. On mobile the
  // 100dvh container + Safari toolbar + not-yet-loaded photos settle AFTER first paint,
  // so re-assert a couple of times (and again as history images load — see onLoad below).
  useLayoutEffect(() => {
    if (didInitialScroll.current) return
    didInitialScroll.current = true
    scrollToBottom()
    const t1 = setTimeout(scrollToBottom, 60)
    const t2 = setTimeout(scrollToBottom, 250)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  // Pin to the newest message on send/receive, but NOT when prepending older history.
  useEffect(() => {
    if (!stickBottom.current) return
    const el = scrollRef.current
    if (!el) return
    requestAnimationFrame(() => requestAnimationFrame(() => (el.scrollTop = el.scrollHeight)))
  }, [history.length, loading, paywall, error])

  // Rotate a fun fact while the AI is thinking.
  useEffect(() => {
    if (!loading) return
    const id = setInterval(() => setFactIndex((i) => (i + 1) % FUN_FACTS.length), 3500)
    return () => clearInterval(id)
  }, [loading])

  async function loadOlder() {
    const el = scrollRef.current
    const oldest = history[0]?.createdAt
    if (!el || !oldest || loadingOlder || !hasMore) return
    setLoadingOlder(true)
    stickBottom.current = false
    try {
      const res = await fetch(`/api/triage/messages?petId=${petId}&before=${encodeURIComponent(oldest)}`)
      if (!res.ok) return
      const json = (await res.json()) as { messages: Msg[]; hasMore: boolean }
      const prevHeight = el.scrollHeight
      const prevTop = el.scrollTop
      setHistory((h) => [...json.messages, ...h])
      setHasMore(json.hasMore)
      requestAnimationFrame(() => {
        el.scrollTop = prevTop + (el.scrollHeight - prevHeight)
      })
    } finally {
      setLoadingOlder(false)
    }
  }

  function onScroll() {
    const el = scrollRef.current
    if (el && el.scrollTop < 80) loadOlder()
  }

  function addFiles(list: FileList | null) {
    if (!list) return
    // Snapshot the files NOW — the input's onChange resets value='' right after,
    // which would empty this live FileList before the deferred setFiles runs.
    const incoming = Array.from(list)
    setFiles((f) => {
      const room = MAX_PHOTOS - f.length
      const picks = incoming
        .slice(0, Math.max(0, room))
        .map((file) => ({ file, url: URL.createObjectURL(file) }))
      return [...f, ...picks]
    })
  }
  function removeFile(i: number) {
    setFiles((f) => {
      URL.revokeObjectURL(f[i].url)
      return f.filter((_, idx) => idx !== i)
    })
  }

  async function uploadPhotos(): Promise<{ paths: string[]; previews: string[] }> {
    if (!files.length) return { paths: [], previews: [] }
    const sb = supabaseBrowser()
    const {
      data: { user },
    } = await sb.auth.getUser()
    if (!user) return { paths: [], previews: [] }
    const paths: string[] = []
    for (const { file } of files) {
      const jpeg = await toJpeg(file)
      const path = `${user.id}/${petId}/${crypto.randomUUID()}.jpg`
      const { error: upErr } = await sb.storage
        .from('pet-photos')
        .upload(path, jpeg, { contentType: 'image/jpeg' })
      if (upErr) throw upErr
      paths.push(path)
    }
    return { paths, previews: files.map((f) => f.url) }
  }

  async function ask() {
    const message = input.trim()
    if (!message && files.length === 0) return
    setLoading(true)
    setError(null)
    setPaywall(false)

    let uploaded: { paths: string[]; previews: string[] }
    try {
      uploaded = await uploadPhotos()
    } catch {
      setLoading(false)
      setError('Photo upload failed. Try a different image or ask without one.')
      return
    }

    stickBottom.current = true
    setHistory((h) => [...h, { role: 'user', content: message, imageUrls: uploaded.previews }])
    setInput('')

    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ petId, message, imagePaths: uploaded.paths }),
    })
    setLoading(false)
    setFiles([])

    if (res.status === 402) {
      setPaywall(true)
      track('paywall_shown')
      return
    }
    if (res.status === 503) {
      setError('Our safety check is briefly unavailable. Please try again in a moment.')
      return
    }
    if (res.status === 422) {
      setError('That looks like it violates our guidelines. Please keep it about your pet’s health.')
      return
    }
    if (res.status === 502) {
      setError('Our AI is briefly unavailable. Please try again in a moment.')
      return
    }
    if (res.status === 429) {
      setError('You’re going a bit fast — give it a few seconds and try again.')
      return
    }
    if (res.status === 413) {
      setError('That message is a bit long — please shorten it and try again.')
      return
    }
    if (!res.ok) {
      setError('Something went wrong. Please try again.')
      return
    }
    const data = (await res.json()) as
      | { kind: 'chat'; reply: string }
      | { kind: 'triage'; result: TriageResult }
    stickBottom.current = true
    if (data.kind === 'chat') {
      setHistory((h) => [...h, { role: 'assistant', content: data.reply, data: null }])
    } else {
      track('triage_completed', { severity: data.result.severity })
      setHistory((h) => [...h, { role: 'assistant', content: data.result.headline, data: data.result }])
    }
  }

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col">
      <div className="mb-3">
        <Link href={`/pets/${petId}`} className="text-sm hover:underline" style={{ color: '#8A8275' }}>
          ← {petName}
        </Link>
        <h1 className="font-display text-2xl">Ask about {petName}</h1>
        <p className="text-xs" style={{ color: '#8A8275' }}>
          with {name}, {petName}’s care companion
        </p>
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {loadingOlder && (
          <p className="py-1 text-center text-xs" style={{ color: '#8A8275' }}>
            Loading earlier messages…
          </p>
        )}

        {history.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#E7DECE] p-6 text-center text-sm" style={{ color: '#5C5448' }}>
            Tell {name} what’s going on with {petName}, like symptoms, behavior, or a photo, and you’ll get
            clear, personal guidance.
          </div>
        )}

        {history.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex items-start justify-end gap-2">
              <div
                className="max-w-[80%] rounded-2xl rounded-tr-sm px-3 py-2 text-sm text-white"
                style={{ background: '#1F6F5C' }}
              >
                {m.imageUrls && m.imageUrls.length > 0 && (
                  <Photos
                    urls={m.imageUrls}
                    onImgLoad={() => {
                      if (stickBottom.current) scrollToBottom()
                    }}
                  />
                )}
                {m.content && <span>{m.content}</span>}
              </div>
              <Avatar label={userInitial} bg="#D9853B" />
            </div>
          ) : (
            <div key={i} className="flex items-start gap-2">
              <Avatar label={name} bg="#1F6F5C" />
              <div className="min-w-0 flex-1">
                {m.data ? (
                  <TriageResultCard result={m.data} />
                ) : (
                  <div className="rounded-2xl rounded-tl-sm border border-[#E7DECE] bg-[#FFFDF8] p-3 text-sm">
                    {m.content}
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {loading && (
          <div className="rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-5 text-center">
            <div className="pcp-float mx-auto mb-2 text-3xl">🐾</div>
            <p className="font-display text-lg text-[#15302B]">{name} is checking on {petName}…</p>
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

        {paywall && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
            <p className="font-medium">You’ve used your free check.</p>
            <p className="text-muted-foreground">
              Start your <strong>7-day free trial</strong> to keep asking about {petName} — unlimited
              triage, full history, and reminders. Cancel anytime.
            </p>
            <Link
              href="/billing"
              className="mt-2 inline-block rounded-full px-4 py-2 text-white"
              style={{ background: '#1F6F5C' }}
            >
              Start free trial
            </Link>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      {/* Composer sits below the scroll area, always visible without scrolling */}
      <div className="mt-3 space-y-2 border-t border-[#E7DECE] pb-1 pt-3" style={{ background: '#FAF6EE' }}>
        {history.length === 0 && !input && (
          <div className="flex flex-wrap gap-1.5">
            {QUICK_STARTS.map((q) => (
              <button
                key={q}
                onClick={() => setInput(`${petName} has ${q.toLowerCase()}: `)}
                className="rounded-full border border-[#E7DECE] bg-[#FFFDF8] px-3 py-1 text-xs"
                style={{ color: '#5C5448' }}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <button
                  onClick={() => removeFile(i)}
                  aria-label="Remove photo"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          className="w-full rounded-xl border border-[#E7DECE] bg-[#FFFDF8] p-3 text-sm"
          rows={2}
          placeholder={`What's going on with ${petName}?`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask()
          }}
        />
        <div className="flex items-center gap-2">
          <label
            className={`cursor-pointer rounded-full border border-[#E7DECE] bg-[#FFFDF8] px-3 py-2 text-sm ${files.length >= MAX_PHOTOS ? 'opacity-50' : ''}`}
          >
            {files.length ? `📷 ${files.length}/${MAX_PHOTOS}` : '📷 Photo'}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={files.length >= MAX_PHOTOS}
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <button
            className="ml-auto rounded-full px-6 py-2 font-medium text-white disabled:opacity-50"
            style={{ background: '#1F6F5C' }}
            onClick={ask}
            disabled={loading || (!input.trim() && files.length === 0)}
          >
            {loading ? 'Thinking…' : 'Ask'}
          </button>
        </div>
        <MedicalDisclaimer />
      </div>
    </div>
  )
}
