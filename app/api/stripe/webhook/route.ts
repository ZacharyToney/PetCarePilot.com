import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/billing/stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmail, trialStartedEmail } from '@/lib/email'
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
      break
    }
  }

  return NextResponse.json({ received: true })
}
