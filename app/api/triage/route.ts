import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { canRunTriage, type Entitlement } from '@/lib/billing/entitlements'
import { runChatTurn } from '@/lib/triage/respond'
import { moderateText, moderateImage } from '@/lib/moderation/sightengine'
import type { Json } from '@/lib/database.types'

export async function POST(req: Request) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { petId, message, imageUrl } = (await req.json()) as {
    petId?: string
    message?: string
    imageUrl?: string
  }
  const text = (message ?? '').trim()
  // A message OR a photo is required (a photo on its own is fine).
  if (!petId || (!text && !imageUrl)) return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  // Input validation
  if (text.length > 4000) return NextResponse.json({ error: 'too_long' }, { status: 413 })
  if (imageUrl && !/^https:\/\//.test(imageUrl)) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  // RLS also enforces ownership, but fail fast with a clear 404.
  const { data: pet } = await supabase.from('pets').select('id,name').eq('id', petId).single()
  if (!pet) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  // Common-sense rate limit: at most ~8 questions / 60s per pet.
  const since = new Date(Date.now() - 60_000).toISOString()
  const { count: recent } = await supabase
    .from('triage_messages')
    .select('id', { count: 'exact', head: true })
    .eq('pet_id', petId)
    .eq('role', 'user')
    .gte('created_at', since)
  if ((recent ?? 0) >= 8) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('plan,subscription_status,trial_ends_at')
    .eq('id', user.id)
    .single()
  const { data: usage } = await supabase
    .from('usage_counters')
    .select('triage_count')
    .eq('user_id', user.id)
    .maybeSingle()

  const decision = canRunTriage(profile as Entitlement, usage?.triage_count ?? 0)
  if (!decision.allowed) {
    return NextResponse.json({ error: 'paywall', reason: decision.reason }, { status: 402 })
  }

  // Content moderation (server-authoritative; fails open on API errors so anxious owners aren't blocked).
  if (text) {
    const textCheck = await moderateText(text)
    if (!textCheck.ok) {
      return NextResponse.json({ error: 'flagged', reasons: textCheck.reasons }, { status: 422 })
    }
  }
  if (imageUrl) {
    const imageCheck = await moderateImage(imageUrl)
    if (!imageCheck.ok) {
      return NextResponse.json({ error: 'flagged', reasons: imageCheck.reasons }, { status: 422 })
    }
  }

  // Recent conversation (before this message) so follow-ups have context.
  const { data: recentMsgs } = await supabase
    .from('triage_messages')
    .select('role,content')
    .eq('pet_id', petId)
    .order('created_at', { ascending: false })
    .limit(16)
  const history = (recentMsgs ?? []).reverse()

  await supabase
    .from('triage_messages')
    .insert({ pet_id: petId, role: 'user', content: text || '📷 Photo', image_url: imageUrl ?? null })

  // With a photo and no words, give the model a prompt so it assesses the image.
  const effectiveMessage = text || `Please take a look at this photo of ${pet.name}.`

  let turn
  try {
    turn = await runChatTurn({ petId, petName: pet.name, history, message: effectiveMessage, imageUrl })
  } catch (err) {
    console.error('[api/triage] runChatTurn failed:', err)
    return NextResponse.json({ error: 'ai_unavailable' }, { status: 502 })
  }

  if (turn.kind === 'chat') {
    await supabase
      .from('triage_messages')
      .insert({ pet_id: petId, role: 'assistant', content: turn.reply, data: null })
    return NextResponse.json({ kind: 'chat', reply: turn.reply })
  }

  const result = turn.result
  await supabase
    .from('triage_messages')
    .insert({ pet_id: petId, role: 'assistant', content: result.headline, data: result as unknown as Json })

  // Only a real triage counts against the free check.
  await supabase
    .from('usage_counters')
    .upsert({ user_id: user.id, triage_count: (usage?.triage_count ?? 0) + 1 }, { onConflict: 'user_id' })

  return NextResponse.json({ kind: 'triage', result })
}
