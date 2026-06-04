import { notFound } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { TriageChat } from '@/components/triage-chat'
import { loadMessages } from '@/lib/triage/messages'

export default async function TriagePage({ params }: { params: Promise<{ petId: string }> }) {
  const { petId } = await params
  const supabase = await getSupabaseServer()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const userInitial = (user?.email?.[0] ?? 'U').toUpperCase()

  const { data: pet } = await supabase.from('pets').select('id,name').eq('id', petId).single()
  if (!pet) notFound()

  // Load only the most recent window; older messages stream in on scroll-up.
  const { messages, hasMore } = await loadMessages(petId)

  return (
    <TriageChat
      petId={pet.id}
      petName={pet.name}
      initialMessages={messages}
      hasMoreInitial={hasMore}
      userInitial={userInitial}
    />
  )
}
