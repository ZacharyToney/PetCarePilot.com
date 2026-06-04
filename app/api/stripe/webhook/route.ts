import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/billing/stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmail, trialStartedEmail } from '@/lib/email'
import { sendCapiEvent } from '@/lib/analytics/capi'
import { sendGaEvent } from '@/lib/analytics/ga'
import { getAttribution } from '@/lib/analytics/attribution'
import { planValue } from '@/lib/analytics/events'
import type { Database } from '@/lib/database.types'

const toIso = (unix: number | null) => (unix ? new Date(unix * 1000).toISOString() : null)

type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

function mapStatus(s: Stripe.Subscription.Status): Database['public']['Enums']['sub_status'] {
  if (s === 'active') return 'active'
  if (s === 'trialing') return 'trialing'
  if (s === 'past_due') return 'past_due'
  return 'canceled'
}

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature')
  const body = await req.text()

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'bad_signature' }, { status: 400 })
  }

  const admin = supabaseAdmin()
  const setByCustomer = (customerId: string, fields: ProfileUpdate) =>
    admin.from('profiles').update(fields).eq('stripe_customer_id', customerId)

  switch (event.type) {
    case 'checkout.session.completed': {
      // Every Checkout starts a 7-day trial, so a completed session = trial started.
      const s = event.data.object as Stripe.Checkout.Session
      if (s.customer) {
        let trialEndsAt: string | null = null
        if (s.subscription) {
          try {
            const sub = await stripe.subscriptions.retrieve(String(s.subscription))
            trialEndsAt = toIso(sub.trial_end)
          } catch {}
        }
        await setByCustomer(String(s.customer), {
          subscription_status: 'trialing',
          plan: 'pro',
          trial_ends_at: trialEndsAt,
        })
        const { data: prof } = await admin
          .from('profiles')
          .select('email')
          .eq('stripe_customer_id', String(s.customer))
          .single()
        if (prof?.email) {
          await sendEmail({
            to: prof.email,
            subject: 'Your PetCarePilot trial has started 🐾',
            html: trialStartedEmail(),
          })
        }
        // Server-side StartTrial conversion (Meta CAPI + GA4). Shares trial_event_id with the
        // browser event fired on the ?upgraded redirect so Meta dedupes the pair. Prefer the
        // persisted first-touch attribution (survives the magic-link hop), fall back to the
        // checkout-time cookies in metadata.
        const md = s.metadata ?? {}
        const attr = await getAttribution(prof?.email)
        const value = planValue(md.interval)
        await sendCapiEvent({
          eventName: 'StartTrial',
          eventId: md.trial_event_id || `trial_${s.id}`,
          email: prof?.email,
          userId: md.user_id,
          value,
          fbp: attr?.fbp ?? md.fbp,
          fbc: attr?.fbc ?? md.fbc,
          clientIp: md.client_ip,
          clientUserAgent: md.client_ua,
        })
        await sendGaEvent({
          name: 'start_trial',
          clientId: attr?.ga_client_id,
          userId: md.user_id,
          params: { value, currency: 'USD', transaction_id: String(s.subscription ?? s.id) },
        })
      }
      break
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      // Handles trial→active conversion, payment failures, and cancellations.
      const sub = event.data.object as Stripe.Subscription
      const status = mapStatus(sub.status)
      await setByCustomer(String(sub.customer), {
        subscription_status: status,
        plan: status === 'canceled' ? 'free' : 'pro',
        trial_ends_at: toIso(sub.trial_end),
      })
      // Fire the paid Subscribe conversion exactly once: on the trialing→active
      // transition. Deterministic event_id makes Stripe webhook retries idempotent.
      const prev = (event.data as { previous_attributes?: { status?: string } }).previous_attributes
      if (event.type === 'customer.subscription.updated' && sub.status === 'active' && prev?.status === 'trialing') {
        const { data: prof } = await admin
          .from('profiles')
          .select('id,email')
          .eq('stripe_customer_id', String(sub.customer))
          .single()
        const attr = await getAttribution(prof?.email)
        const userId = (sub.metadata?.user_id as string | undefined) ?? prof?.id
        const value = planValue(sub.metadata?.interval as string | undefined)
        const clientIp = sub.metadata?.client_ip as string | undefined
        const clientUserAgent = sub.metadata?.client_ua as string | undefined
        await sendCapiEvent({
          eventName: 'Subscribe',
          eventId: `subscribe_${sub.id}`,
          email: prof?.email,
          userId,
          value,
          fbp: attr?.fbp,
          fbc: attr?.fbc,
          clientIp,
          clientUserAgent,
        })
        // Also fire Purchase so Meta campaigns can optimize/report on Purchase (distinct
        // event_id from Subscribe so they aren't deduped against each other).
        await sendCapiEvent({
          eventName: 'Purchase',
          eventId: `purchase_${sub.id}`,
          email: prof?.email,
          userId,
          value,
          fbp: attr?.fbp,
          fbc: attr?.fbc,
          clientIp,
          clientUserAgent,
        })
        await sendGaEvent({
          name: 'purchase',
          clientId: attr?.ga_client_id,
          userId,
          params: { value, currency: 'USD', transaction_id: String(sub.id) },
        })
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
