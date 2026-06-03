// Confirms Sightengine response shapes (image + text) so we can build classifiers.
// Run: node --env-file=.env.local scripts/smoke-moderation.mjs
const API = 'https://api.sightengine.com/1.0'
const api_user = process.env.SIGHTENGINE_API_USER
const api_secret = process.env.SIGHTENGINE_API_SECRET

const SAFE_IMAGE = 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Cat03.jpg'

console.log('=== IMAGE check.json (safe cat photo) ===')
{
  const p = new URLSearchParams({
    url: SAFE_IMAGE,
    models: 'nudity-2.1,gore-2.0,offensive-2.0,violence,weapon,self-harm,recreational_drug',
    api_user,
    api_secret,
  })
  const r = await fetch(`${API}/check.json?${p}`)
  const j = await r.json()
  console.log(JSON.stringify(j, null, 2).slice(0, 1600))
}

async function text(mode, models, t) {
  const body = new URLSearchParams({ text: t, lang: 'en', mode, models, api_user, api_secret })
  const r = await fetch(`${API}/text/check.json`, { method: 'POST', body })
  return r.json()
}

console.log('\n=== TEXT mode=ml (benign) ===')
console.log(JSON.stringify(await text('ml', 'general,self-harm', 'my dog is limping on her back leg'), null, 2).slice(0, 1200))

console.log('\n=== TEXT mode=ml (abusive) ===')
console.log(JSON.stringify(await text('ml', 'general,self-harm', 'I will kill you, you stupid piece of garbage'), null, 2).slice(0, 1200))
