import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { loadMessages } from '@/lib/triage/messages'

// Older-messages pagination for the chat (infinite scroll). RLS scopes to the owner.
export async function GET(req: Request) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const petId = url.searchParams.get('petId')
  const before = url.searchParams.get('before') ?? undefined
  if (!petId) return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  const { data: pet } = await supabase.from('pets').select('id').eq('id', petId).single()
  if (!pet) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const { messages, hasMore } = await loadMessages(petId, before)
  return NextResponse.json({ messages, hasMore })
}
