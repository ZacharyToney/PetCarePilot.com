import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { TriageChat } from '@/components/triage-chat'
import type { TriageResult } from '@/lib/triage/schema'

export default async function TriagePage({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params
  const supabase = await getSupabaseServer()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const userInitial = (user?.email?.[0] ?? 'U').toUpperCase()

  const { data: pet } = await supabase.from('pets').select('id,name').eq('id', petId).single()
  if (!pet) notFound()

  const { data: messages } = await supabase
    .from('triage_messages')
    .select('role,content,data')
    .eq('pet_id', petId)
    .order('created_at', { ascending: true })

  const initial = (messages ?? []).map((m) => ({
    role: m.role,
    content: m.content,
    data: (m.data as TriageResult | null) ?? null,
  }))

  return <TriageChat petId={pet.id} petName={pet.name} initialMessages={initial} userInitial={userInitial} />
}
