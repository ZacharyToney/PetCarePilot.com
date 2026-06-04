import { getSupabaseServer } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { TriageResult } from './schema'

export const PAGE_SIZE = 25

export type ClientMsg = {
  role: string
  content: string
  data: TriageResult | null
  createdAt: string
  imageUrls: string[]
}

// Loads a window of a pet's chat messages (RLS-scoped to the owner), newest-first with
// an optional `before` cursor, returned ascending with FRESH signed image URLs (stored
// signed URLs expire, so we re-sign from the persisted paths on every load).
export async function loadMessages(
  petId: string,
  before?: string,
): Promise<{ messages: ClientMsg[]; hasMore: boolean }> {
  const supabase = await getSupabaseServer()
  let q = supabase
    .from('triage_messages')
    .select('role,content,data,created_at,image_paths')
    .eq('pet_id', petId)
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE + 1)
  if (before) q = q.lt('created_at', before)
  const { data: rows } = await q

  const list = rows ?? []
  const hasMore = list.length > PAGE_SIZE
  const page = list.slice(0, PAGE_SIZE).reverse() // oldest → newest

  // Batch-sign every referenced photo path.
  const allPaths = [...new Set(page.flatMap((m) => m.image_paths ?? []))]
  const urlByPath = new Map<string, string>()
  if (allPaths.length) {
    // Service-role signing (reliable); the message query above is RLS-scoped to the owner.
    const { data: signed } = await supabaseAdmin().storage.from('pet-photos').createSignedUrls(allPaths, 3600)
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl)
    }
  }

  const messages: ClientMsg[] = page.map((m) => ({
    role: m.role,
    content: m.content,
    data: (m.data as TriageResult | null) ?? null,
    createdAt: m.created_at,
    imageUrls: (m.image_paths ?? [])
      .map((p) => urlByPath.get(p))
      .filter((u): u is string => !!u),
  }))
  return { messages, hasMore }
}
