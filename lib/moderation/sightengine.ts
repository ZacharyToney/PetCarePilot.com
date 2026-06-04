const API = 'https://api.sightengine.com/1.0'

function creds() {
  return {
    api_user: process.env.SIGHTENGINE_API_USER ?? '',
    api_secret: process.env.SIGHTENGINE_API_SECRET ?? '',
  }
}

export interface ModerationResult {
  ok: boolean
  reasons: string[]
  // True when the moderation service couldn't be reached/parsed — the caller should
  // block the request and show a "temporarily unavailable" message (fail closed).
  unavailable?: boolean
}

function num(x: unknown): number {
  return typeof x === 'number' ? x : 0
}

// ---------- TEXT (mode=ml → moderation_classes) ----------
// High thresholds so legitimate health descriptions ("my dog is bleeding badly")
// don't trip the filter — we only block clearly abusive/sexual/hateful input.
const TEXT_THRESHOLDS: Record<string, number> = {
  sexual: 0.6,
  discriminatory: 0.6,
  insulting: 0.85,
  toxic: 0.85,
}

export function classifyText(json: unknown): ModerationResult {
  const m = (json as { moderation_classes?: Record<string, number> })?.moderation_classes ?? {}
  const reasons: string[] = []
  for (const [cls, thr] of Object.entries(TEXT_THRESHOLDS)) {
    if (num(m[cls]) >= thr) reasons.push(cls)
  }
  return { ok: reasons.length === 0, reasons }
}

export async function moderateText(text: string): Promise<ModerationResult> {
  if (!text.trim()) return { ok: true, reasons: [] }
  try {
    const body = new URLSearchParams({ text, lang: 'en', mode: 'ml', models: 'general,self-harm', ...creds() })
    const r = await fetch(`${API}/text/check.json`, { method: 'POST', body })
    const j = (await r.json()) as { status?: string }
    if (j?.status !== 'success') return { ok: false, reasons: [], unavailable: true }
    return classifyText(j)
  } catch {
    return { ok: false, reasons: [], unavailable: true }
  }
}

// ---------- IMAGE (check.json → per-model score objects) ----------
export function classifyImage(json: unknown): ModerationResult {
  // External Sightengine JSON is loosely shaped; num() coerces each access safely.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = json as Record<string, any>
  const reasons: string[] = []

  const n = j?.nudity
  if (n && Math.max(num(n.sexual_activity), num(n.sexual_display), num(n.erotica), num(n.very_suggestive)) >= 0.5)
    reasons.push('nudity')
  if (num(j?.gore?.prob) >= 0.6) reasons.push('gore')
  if (num(j?.offensive?.prob) >= 0.6) reasons.push('offensive')
  if (num(j?.violence?.prob) >= 0.6) reasons.push('violence')
  if (num(j?.['self-harm']?.prob) >= 0.6) reasons.push('self-harm')
  if (num(j?.recreational_drug?.prob) >= 0.6) reasons.push('drugs')

  // weapon model returns per-class scores; flag if any class is high.
  const w = j?.weapon
  if (w) {
    const classes = (w.classes ?? w) as Record<string, unknown>
    const scores = Object.values(classes).filter((v): v is number => typeof v === 'number')
    if (scores.length && Math.max(...scores) >= 0.6) reasons.push('weapon')
  }

  return { ok: reasons.length === 0, reasons }
}

export async function moderateImage(url: string): Promise<ModerationResult> {
  try {
    const p = new URLSearchParams({
      url,
      models: 'nudity-2.1,gore-2.0,offensive-2.0,violence,weapon,self-harm,recreational_drug',
      ...creds(),
    })
    const r = await fetch(`${API}/check.json?${p}`)
    const j = (await r.json()) as { status?: string }
    if (j?.status !== 'success') return { ok: false, reasons: [], unavailable: true }
    return classifyImage(j)
  } catch {
    return { ok: false, reasons: [], unavailable: true }
  }
}
