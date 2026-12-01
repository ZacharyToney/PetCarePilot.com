// Reproduce the prod photo path with a REAL uploaded image:
// service-role sign → fetch → vision. Run: node --env-file=.env.local scripts/debug-vision-real.mjs
import { createClient } from '@supabase/supabase-js'
import { generateText } from 'ai'

// Storage path of a real uploaded photo in the pet-photos bucket, e.g. <user_id>/<pet_id>/<file>.jpg
const PATH = process.env.DEBUG_PATH
if (!PATH) {
  console.error('Set DEBUG_PATH to a pet-photos object path')
  process.exit(1)
}

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
)

const { data: signed, error: signErr } = await sb.storage.from('pet-photos').createSignedUrl(PATH, 600)
console.log('signErr:', signErr)
console.log('signedUrl host:', signed?.signedUrl ? new URL(signed.signedUrl).host : '(none)')

const res = await fetch(signed.signedUrl)
console.log('fetch status:', res.status, '| content-type:', res.headers.get('content-type'))
const bytes = new Uint8Array(await res.arrayBuffer())
console.log('bytes:', bytes.length)

const MODELS = [
  process.env.TRIAGE_MODEL ?? 'anthropic/claude-haiku-4-5',
  'openai/gpt-4.1-mini',
  'google/gemini-2.5-flash',
  'anthropic/claude-sonnet-4-6',
]

for (const model of MODELS) {
  console.log(`\n=== ${model} ===`)
  try {
    const r = await generateText({
      model,
      maxRetries: 2,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Describe this pet photo briefly.' },
            { type: 'image', image: bytes, mediaType: 'image/jpeg' },
          ],
        },
      ],
    })
    console.log('  finishReason:', r.finishReason, '| text.length:', r.text.length)
    console.log(r.text.length ? `  ✅ ${r.text.slice(0, 200)}` : '  ⚠️ EMPTY TEXT (this is the silent-null bug)')
  } catch (err) {
    console.log('  ❌ name:', err?.name, '| message:', err?.message)
    if (err?.statusCode) console.log('  statusCode:', err.statusCode)
    if (err?.responseBody) console.log('  responseBody:', String(err.responseBody).slice(0, 400))
    if (err?.cause?.responseBody) console.log('  cause.responseBody:', String(err.cause.responseBody).slice(0, 400))
  }
}
