import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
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

  const { petId, message, imagePaths } = (await req.json()) as {
    petId?: string
    message?: string
    imagePaths?: string[]
  }
  const text = (message ?? '').trim()
  const paths = (Array.isArray(imagePaths) ? imagePaths : []).slice(0, 4)
  // A message OR at least one photo is required (a photo on its own is fine).
  if (!petId || (!text && paths.length === 0)) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }
  if (text.length > 4000) return NextResponse.json({ error: 'too_long' }, { status: 413 })
  // Photos must be this user's own uploads (guards against path traversal / other users' files).
  if (paths.some((p) => typeof p !== 'string' || !p.startsWith(`${user.id}/`))) {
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

  // Sign the user's uploaded photos for moderation + vision. Use the service-role client:
  // ownership is already validated above, and user-scoped signing was intermittently
  // producing URLs our own server couldn't fetch (then photos "didn't come through").
  let imageUrls: string[] = []
  if (paths.length) {
    const { data: signed, error: signErr } = await supabaseAdmin()
      .storage.from('pet-photos')
      .createSignedUrls(paths, 3600)
    if (signErr) console.error('[api/triage] sign failed:', signErr.message)
    imageUrls = (signed ?? []).map((s) => s.signedUrl).filter((u): u is string => !!u)
    if (imageUrls.length < paths.length) {
      console.error(`[api/triage] signed ${imageUrls.length}/${paths.length} photos`)
    }
  }

  // Content moderation (server-authoritative). Fails CLOSED: if the moderation service is
  // unreachable we block with a 503 so nothing is ever processed unmoderated.
  if (text) {
    const textCheck = await moderateText(text)
    if (textCheck.unavailable) {
      return NextResponse.json({ error: 'moderation_unavailable' }, { status: 503 })
    }
    if (!textCheck.ok) {
      return NextResponse.json({ error: 'flagged', reasons: textCheck.reasons }, { status: 422 })
    }
  }
  if (imageUrls.length) {
    const checks = await Promise.all(imageUrls.map((u) => moderateImage(u)))
    if (checks.some((c) => c.unavailable)) {
      return NextResponse.json({ error: 'moderation_unavailable' }, { status: 503 })
    }
    const flagged = checks.find((c) => !c.ok)
    if (flagged) {
      return NextResponse.json({ error: 'flagged', reasons: flagged.reasons }, { status: 422 })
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
    .insert({ pet_id: petId, role: 'user', content: text || '📷 Photo', image_paths: paths.length ? paths : null })

  // With photos and no words, give the model a prompt so it assesses the image(s).
  const effectiveMessage =
    text || `Please take a look at ${paths.length > 1 ? 'these photos' : 'this photo'} of ${pet.name}.`

  let turn
  try {
    turn = await runChatTurn({ petId, petName: pet.name, history, message: effectiveMessage, imageUrls })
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
