import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { Json } from '@/lib/database.types'

// Daily sweep: for meds due within 24h, drop a reminder event onto the pet's timeline.
// Guarded by CRON_SECRET (Vercel Cron sends it as a Bearer token).
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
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

  return NextResponse.json({ ok: true, reminders: created })
}
