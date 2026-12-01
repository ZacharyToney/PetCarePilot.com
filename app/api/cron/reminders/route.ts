import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmail, trialEndingEmail } from '@/lib/email'
import type { Json } from '@/lib/database.types'

// Daily sweep: for meds due within 24h, drop a reminder event onto the pet's timeline.
// Guarded by CRON_SECRET (Vercel Cron sends it as a Bearer token).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const admin = supabaseAdmin()
  const horizon = new Date(Date.now() + 86_400_000).toISOString()

  const { data: dueMeds } = await admin
    .from('pet_meds')
    .select('id,pet_id,name,next_due_at')
    .eq('active', true)
    .not('next_due_at', 'is', null)
    .lte('next_due_at', horizon)

  let created = 0
  for (const med of dueMeds ?? []) {
    await admin.from('health_events').insert({
      pet_id: med.pet_id,
      type: 'note',
      summary: `Reminder: ${med.name} is due`,
      payload: { kind: 'reminder', med_id: med.id, next_due_at: med.next_due_at } as Json,
    })
    created++
  }

  // Trial-ending reminders: trialing users whose trial ends within ~2 days, not yet reminded.
  const trialHorizon = new Date(Date.now() + 2 * 86_400_000).toISOString()
  const nowIso = new Date().toISOString()
  const { data: endingTrials } = await admin
    .from('profiles')
    .select('id,email,trial_ends_at')
    .eq('subscription_status', 'trialing')
    .eq('trial_reminded', false)
    .not('trial_ends_at', 'is', null)
    .gt('trial_ends_at', nowIso)
    .lte('trial_ends_at', trialHorizon)

  let trialEmails = 0
  for (const p of endingTrials ?? []) {
    if (p.email) {
      await sendEmail({ to: p.email, subject: 'Your PetCarePilot trial ends soon', html: trialEndingEmail() })
      trialEmails++
    }
    await admin.from('profiles').update({ trial_reminded: true }).eq('id', p.id)
  }

  return NextResponse.json({ ok: true, reminders: created, trialEmails })
}
