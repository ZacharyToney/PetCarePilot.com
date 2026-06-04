import { supabaseAdmin } from '@/lib/supabase/admin'
import type { Database } from '@/lib/database.types'

// Server-only. First-touch ad attribution persisted at email-submit and read back when a
// conversion fires (after the magic-link browser hop), keyed by lowercased email.

export type Attribution = Database['public']['Tables']['lead_attribution']['Row']
export type AttributionFields = Omit<Attribution, 'email' | 'created_at' | 'updated_at'>

// Pull the persisted attribution for an email (lowercased). Never throws.
export async function getAttribution(email: string | null | undefined): Promise<Attribution | null> {
  if (!email) return null
  try {
    const { data } = await supabaseAdmin()
      .from('lead_attribution')
      .select('*')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle()
    return data ?? null
  } catch (err) {
    console.error('[attribution] read failed:', err)
    return null
  }
}

// Upsert attribution for an email. coalesce(new, existing) so a later partial submit never
// wipes earlier-captured values. Never throws.
export async function upsertAttribution(email: string, fields: Partial<AttributionFields>): Promise<void> {
  const key = email.trim().toLowerCase()
  try {
    const existing = await getAttribution(key)
    const merged: Database['public']['Tables']['lead_attribution']['Insert'] = {
      email: key,
      updated_at: new Date().toISOString(),
    }
    const keys: (keyof AttributionFields)[] = [
      'fbc', 'fbp', 'fbclid', 'ga_client_id',
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'landing_url',
    ]
    for (const k of keys) {
      const next = fields[k] ?? existing?.[k] ?? null
      if (next != null) merged[k] = next
    }
    const { error } = await supabaseAdmin().from('lead_attribution').upsert(merged, { onConflict: 'email' })
    if (error) console.error('[attribution] upsert failed:', error)
  } catch (err) {
    console.error('[attribution] upsert error:', err)
  }
}

// Meta's _fbc cookie encodes the ad click; if it's missing but we have the raw fbclid,
// reconstruct it as fb.1.<ms>.<fbclid> so we still get strong click-level matching.
export function fbcFromClick(fbc: string | null | undefined, fbclid: string | null | undefined): string | null {
  if (fbc) return fbc
  if (!fbclid) return null
  return `fb.1.${Date.now()}.${fbclid}`
}

// The _ga cookie is "GA1.<n>.<clientId>"; GA4 wants just the <clientId> (e.g. "12345.67890").
export function gaClientId(rawGaCookie: string | null | undefined): string | null {
  if (!rawGaCookie) return null
  const m = rawGaCookie.match(/^GA\d\.\d\.(.+)$/)
  return m ? m[1] : rawGaCookie
}
