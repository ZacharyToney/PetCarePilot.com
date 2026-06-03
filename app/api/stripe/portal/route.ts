import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { stripe } from '@/lib/billing/stripe'

export async function POST() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()
  if (!profile?.stripe_customer_id)
    return NextResponse.json({ error: 'no_customer' }, { status: 400 })

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
  })
  return NextResponse.json({ url: session.url })
}
