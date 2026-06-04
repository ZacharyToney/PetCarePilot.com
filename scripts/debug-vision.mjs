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

async function viaBytes() {
  // The NEW approach: fetch bytes ourselves, send inline.
  const res = await fetch(IMG)
  const mediaType = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  const bytes = new Uint8Array(await res.arrayBuffer())
  return generateText({
    model: MODEL,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe this pet photo briefly.' },
          { type: 'image', image: bytes, mediaType },
        ],
      },
    ],
  })
}

for (const [label, fn] of [
  ['URL (old)', viaUrl],
  ['inline bytes (new)', viaBytes],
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
