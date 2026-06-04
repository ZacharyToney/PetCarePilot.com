import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { stripe, PRICES, type BillingInterval } from '@/lib/billing/stripe'

export async function POST(req: Request) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { interval, trialEventId, fbp, fbc } = (await req.json()) as {
    interval: BillingInterval
    trialEventId?: string
    fbp?: string
    fbc?: string
  }
  const price = PRICES[interval]
  if (!price) return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  let customerId = profile?.stripe_customer_id ?? undefined
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      metadata: { user_id: user.id },
    })
    customerId = customer.id
    await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id)
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!
  // Carry the conversion context through Stripe so the webhook can emit accurate CAPI
  // events (StartTrial/Subscribe) with a shared event_id + fbp/fbc for match quality.
  const metadata: Record<string, string> = { user_id: user.id, plan: 'pro', interval }
  if (trialEventId) metadata.trial_event_id = trialEventId
  if (fbp) metadata.fbp = fbp
  if (fbc) metadata.fbc = fbc
  // Capture the user's IP + UA here (a real user request) so the webhook's server-side
  // StartTrial/Subscribe/Purchase CAPI events carry them for Meta match quality.
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const clientUa = req.headers.get('user-agent')
  if (clientIp) metadata.client_ip = clientIp
  if (clientUa) metadata.client_ua = clientUa.slice(0, 480)

  const successParams = new URLSearchParams({ upgraded: '1', iv: interval })
  if (trialEventId) successParams.set('ev', trialEventId)

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl}/dashboard?${successParams.toString()}`,
    cancel_url: `${appUrl}/billing`,
    metadata,
    subscription_data: {
      trial_period_days: 7,
      metadata,
    },
  })

  return NextResponse.json({ url: session.url })
}
