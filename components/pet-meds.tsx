'use client'

import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'
import { Autocomplete } from '@/components/autocomplete'
import { MEDICATIONS } from '@/lib/data/medications'

const SCHEDULES = [
  'Daily',
  'Twice daily',
  'Every other day',
  'Weekly',
  'Every 2 weeks',
  'Monthly',
  'Every 3 months',
  'Every 6 months',
  'Yearly',
  'As needed',
]

type Med = { id: string; name: string; schedule: string | null; next_due_at: string | null }

export function PetMeds({ petId, petName, initial }: { petId: string; petName: string; initial: Med[] }) {
  const [meds, setMeds] = useState<Med[]>(initial)
  const [name, setName] = useState('')
  const [schedule, setSchedule] = useState('')
  const [customSchedule, setCustomSchedule] = useState(false)
  const [due, setDue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add() {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    const { data, error } = await supabaseBrowser()
      .from('pet_meds')
      .insert({
        pet_id: petId,
        name: name.trim(),
        schedule: schedule.trim() || null,
        next_due_at: due ? new Date(due).toISOString() : null,
        active: true,
      })
      .select('id,name,schedule,next_due_at')
      .single()
    setSaving(false)
    if (error) {
      setError(error.message)
      return
    }
    setMeds((m) => [...m, data])
    setName('')
    setSchedule('')
    setCustomSchedule(false)
    setDue('')
  }

  async function remove(id: string) {
    setMeds((m) => m.filter((x) => x.id !== id))
    await supabaseBrowser().from('pet_meds').delete().eq('id', id)
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-medium">Meds &amp; reminders</h2>
        <p className="text-xs" style={{ color: '#8A8275' }}>
          We’ll drop a reminder on {petName}’s timeline when something’s due.
        </p>
      </div>

      {meds.length > 0 && (
        <ul className="space-y-2">
          {meds.map((m) => (
            <li
              key={m.id}
              className="flex items-center gap-3 rounded-xl border border-[#E7DECE] bg-[#FFFDF8] p-3 text-sm"
            >
              <span>💊</span>
              <div className="min-w-0">
                <p className="truncate font-medium">{m.name}</p>
                <p className="truncate text-xs" style={{ color: '#8A8275' }}>
                  {[m.schedule, m.next_due_at ? `due ${new Date(m.next_due_at).toLocaleDateString()}` : null]
                    .filter(Boolean)
                    .join(' · ') || 'No schedule set'}
                </p>
              </div>
              <button
                onClick={() => remove(m.id)}
                className="ml-auto text-xs underline"
                style={{ color: '#8A8275' }}
              >
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2 rounded-xl border border-dashed border-[#E7DECE] p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-xs" style={{ color: '#5C5448' }}>
          Medication / vaccine
          <div className="mt-1">
            <Autocomplete
              value={name}
              onChange={setName}
              options={MEDICATIONS}
              placeholder="e.g. Heartgard"
              className="w-full rounded-md border border-[#E7DECE] bg-white px-2 py-1.5 text-sm"
            />
          </div>
        </label>
        <label className="text-xs" style={{ color: '#5C5448' }}>
          Schedule (optional)
          <select
            className="mt-1 w-full rounded-md border border-[#E7DECE] bg-white px-2 py-1.5 text-sm"
            value={customSchedule ? '__other__' : schedule}
            onChange={(e) => {
              const v = e.target.value
              if (v === '__other__') {
                setCustomSchedule(true)
                setSchedule('')
              } else {
                setCustomSchedule(false)
                setSchedule(v)
              }
            }}
          >
            <option value="">Select…</option>
            {SCHEDULES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="__other__">Other…</option>
          </select>
          {customSchedule && (
            <input
              className="mt-1 w-full rounded-md border border-[#E7DECE] px-2 py-1.5 text-sm"
              placeholder="Custom schedule"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
            />
          )}
        </label>
        <label className="text-xs" style={{ color: '#5C5448' }}>
          Next due
          <input
            type="date"
            className="mt-1 w-full rounded-md border border-[#E7DECE] px-2 py-1.5 text-sm"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        <button
          onClick={add}
          disabled={saving || !name.trim()}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 sm:col-span-3"
          style={{ background: '#1F6F5C' }}
        >
          {saving ? 'Adding…' : '+ Add reminder'}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  )
}
