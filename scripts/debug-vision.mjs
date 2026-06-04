// Reproduce / verify the vision describe step through the AI Gateway.
// Run: node --env-file=.env.local scripts/debug-vision.mjs
import { generateText } from 'ai'

const MODEL = process.env.TRIAGE_MODEL ?? 'anthropic/claude-haiku-4-5'
// A source guaranteed to return real image/jpeg bytes to a plain fetch.
const IMG = 'https://httpbin.org/image/jpeg'

async function viaUrl() {
  // The OLD approach: hand the URL to the gateway to fetch (what was failing in prod).
  return generateText({
    model: MODEL,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe this pet photo briefly.' },
          { type: 'image', image: new URL(IMG) },
        ],
      },
    ],
  })
}

async function fetchPart() {
  const res = await fetch(IMG)
  const mediaType = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  const bytes = new Uint8Array(await res.arrayBuffer())
  return { type: 'image', image: bytes, mediaType }
}

async function viaBytes() {
  // Single inline image (the proven single-image path).
  const part = await fetchPart()
  return generateText({
    model: MODEL,
    messages: [{ role: 'user', content: [{ type: 'text', text: 'Describe this pet photo briefly.' }, part] }],
  })
}

async function twoCombined() {
  // Two images in ONE call (the Phase S approach that failed in prod).
  const [a, b] = await Promise.all([fetchPart(), fetchPart()])
  return generateText({
    model: MODEL,
    messages: [{ role: 'user', content: [{ type: 'text', text: 'Describe these two pet photos briefly.' }, a, b] }],
  })
}

async function twoPerImage() {
  // Two images, one call each (the Phase U fix).
  const [a, b] = await Promise.all([fetchPart(), fetchPart()])
  const describe = (part) =>
    generateText({
      model: MODEL,
      messages: [{ role: 'user', content: [{ type: 'text', text: 'Describe this pet photo briefly.' }, part] }],
    })
  const [r1, r2] = await Promise.all([describe(a), describe(b)])
  return { text: `1) ${r1.text.slice(0, 60)} | 2) ${r2.text.slice(0, 60)}` }
}

for (const [label, fn] of [
  ['URL (old)', viaUrl],
  ['inline bytes (single)', viaBytes],
  ['two combined (Phase S)', twoCombined],
  ['two per-image (Phase U fix)', twoPerImage],
]) {
  try {
    const { text } = await fn()
    console.log(`\n✅ ${label}: ${text.slice(0, 200)}`)
  } catch (err) {
    console.log(`\n❌ ${label} FAILED:`)
    console.log('  name:', err?.name)
    console.log('  message:', err?.message)
    if (err?.cause) console.log('  cause:', err.cause)
    if (err?.responseBody) console.log('  responseBody:', err.responseBody)
  }
}
