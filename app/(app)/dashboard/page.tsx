import Link from 'next/link'
import { after } from 'next/server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'
import { sendEmail, welcomeEmail } from '@/lib/email'
import { sendCapiEvent } from '@/lib/analytics/capi'
import { sendGaEvent } from '@/lib/analytics/ga'
import { getAttribution } from '@/lib/analytics/attribution'
import { planValue } from '@/lib/analytics/events'
import { ConversionPixels } from '@/components/conversion-pixels'

const SPECIES_EMOJI: Record<string, string> = {
  dog: '🐶',
  cat: '🐱',
  bird: '🐦',
  rabbit: '🐰',
  reptile: '🦎',
  other: '🐾',
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: pets }, { data: profile }] = await Promise.all([
    supabase.from('pets').select('id,name,species,breed').order('created_at', { ascending: true }),
    supabase.from('profiles').select('welcomed').eq('id', user.id).single(),
  ])

  // Send the welcome email once, on first dashboard visit — and fire the
  // CompleteRegistration conversion (browser + CAPI, deduped by a shared id).
  let registrationEventId: string | null = null
  if (user.email && profile && !profile.welcomed) {
    await sendEmail({ to: user.email, subject: 'Welcome to PetCarePilot 🐾', html: welcomeEmail() })
    await supabase.from('profiles').update({ welcomed: true }).eq('id', user.id)
    registrationEventId = crypto.randomUUID()
    const eventId = registrationEventId
    const email = user.email
    const userId = user.id
    // Capture the user's IP + UA from this (their own) request to raise Meta match quality.
    const h = await headers()
    const clientIp = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
    const clientUserAgent = h.get('user-agent') ?? null
    // Fire CompleteRegistration server-side (CAPI + GA4) with the persisted ad identifiers,
    // matched on email — this is what survives the magic-link browser hop.
    after(async () => {
      const attr = await getAttribution(email)
      await sendCapiEvent({
        eventName: 'CompleteRegistration',
        eventId,
        email,
        userId,
        fbc: attr?.fbc,
        fbp: attr?.fbp,
        clientIp,
        clientUserAgent,
      })
      await sendGaEvent({ name: 'sign_up', clientId: attr?.ga_client_id, userId })
    })
  }

  // After a Stripe checkout we land on /dashboard?upgraded=1&iv=<interval>&ev=<id>;
  // fire the deduped browser StartTrial matching the webhook's CAPI StartTrial.
  const upgraded = sp.upgraded === '1'
  const startTrialEventId = upgraded && typeof sp.ev === 'string' ? sp.ev : null
  const startTrialValue = upgraded ? planValue(typeof sp.iv === 'string' ? sp.iv : undefined) : null

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl tracking-tight">Your pets</h1>
          <p className="text-sm" style={{ color: '#5C5448' }}>
            Tap a pet to ask about their health — anytime.
          </p>
        </div>
        <Link
          href="/pets/new"
          className="shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
          style={{ background: '#1F6F5C' }}
        >
          + Add a pet
        </Link>
      </div>

      {pets?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {pets.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pets/${p.id}`}
                className="flex items-center gap-3 rounded-2xl border border-[#E7DECE] bg-[#FFFDF8] p-4 transition-transform hover:-translate-y-0.5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1E7D6] text-2xl">
                  {SPECIES_EMOJI[p.species] ?? '🐾'}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="truncate text-sm" style={{ color: '#8A8275' }}>
                    {p.breed ?? p.species}
                  </p>
                </div>
                <span className="ml-auto text-lg" style={{ color: '#1F6F5C' }}>
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#E7DECE] bg-[#FFFDF8] p-10 text-center">
          <div className="mb-2 text-4xl">🐾</div>
          <h2 className="font-display text-xl">Add your first pet</h2>
          <p className="mx-auto mt-1 max-w-xs text-sm" style={{ color: '#5C5448' }}>
            Create a profile and PetCarePilot starts building a private health memory just for them.
          </p>
          <Link
            href="/pets/new"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-medium text-white"
            style={{ background: '#1F6F5C' }}
          >
            Add a pet
          </Link>
        </div>
      )}
      <ConversionPixels
        registrationEventId={registrationEventId}
        startTrialEventId={startTrialEventId}
        startTrialValue={startTrialValue}
      />
    </div>
  )
}
