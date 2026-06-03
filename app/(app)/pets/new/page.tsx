'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'
import { maxPets } from '@/lib/billing/entitlements'

const FIELDS = [
  { k: 'name', label: 'Name', type: 'text' },
  { k: 'breed', label: 'Breed', type: 'text' },
  { k: 'birthdate', label: 'Birthdate', type: 'date' },
  { k: 'weight_kg', label: 'Weight (kg)', type: 'number' },
  { k: 'known_conditions', label: 'Known conditions (comma-separated)', type: 'text' },
] as const

export default function NewPetPage() {
  const router = useRouter()
  const [form, setForm] = useState<Record<string, string>>({ species: 'dog', sex: 'female' })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!form.name) {
      setError('Please enter your pet’s name.')
      return
    }
    setSaving(true)
    setError(null)
    const sb = supabaseBrowser()
    const {
      data: { user },
    } = await sb.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const [{ data: profile }, { count }] = await Promise.all([
      sb.from('profiles').select('plan').eq('id', user.id).single(),
      sb.from('pets').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
    ])

    if (profile && count !== null && count >= maxPets(profile.plan)) {
      setSaving(false)
      setError(`Your plan allows ${maxPets(profile.plan)} pet(s). Upgrade in Billing to add more.`)
      return
    }

    const { data, error } = await sb
      .from('pets')
      .insert({
        user_id: user.id,
        name: form.name,
        species: form.species ?? 'dog',
        breed: form.breed || null,
        sex: form.sex || null,
        birthdate: form.birthdate || null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        known_conditions: form.known_conditions
          ? form.known_conditions.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      })
      .select('id')
      .single()

    setSaving(false)
    if (error) {
      setError(error.message)
      return
    }
    router.push(`/pets/${data.id}`)
  }

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">Add your pet</h1>

      <label className="block text-sm">
        <span className="text-muted-foreground">Species</span>
        <select
          className="mt-1 w-full rounded-md border px-3 py-2"
          value={form.species}
          onChange={(e) => setForm({ ...form, species: e.target.value })}
        >
          <option value="dog">Dog</option>
          <option value="cat">Cat</option>
          <option value="bird">Bird</option>
          <option value="rabbit">Rabbit</option>
          <option value="reptile">Reptile</option>
          <option value="other">Other</option>
        </select>
      </label>

      {FIELDS.map((f) => (
        <label key={f.k} className="block text-sm">
          <span className="text-muted-foreground">{f.label}</span>
          <input
            type={f.type}
            className="mt-1 w-full rounded-md border px-3 py-2"
            value={form[f.k] ?? ''}
            onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}
          />
        </label>
      ))}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        className="w-full rounded-md bg-black px-3 py-2 font-medium text-white disabled:opacity-50"
        onClick={save}
        disabled={saving}
      >
        {saving ? 'Saving…' : 'Save pet'}
      </button>
    </div>
  )
}
