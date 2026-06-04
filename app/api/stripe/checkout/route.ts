import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { stripe, PRICES, type BillingInterval } from '@/lib/billing/stripe'

export async function POST(req: Request) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { interval } = (await req.json()) as { interval: BillingInterval }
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
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl}/dashboard?upgraded=1`,
    cancel_url: `${appUrl}/billing`,
    metadata: { user_id: user.id, plan: 'pro' },
    subscription_data: {
      trial_period_days: 7,
      metadata: { user_id: user.id, plan: 'pro' },
    },
  })

  return NextResponse.json({ url: session.url })
}
