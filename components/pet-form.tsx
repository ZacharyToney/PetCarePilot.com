'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'
import { maxPets } from '@/lib/billing/entitlements'
import { Autocomplete, TagAutocomplete } from '@/components/autocomplete'
import { BREEDS } from '@/lib/data/breeds'
import { CONDITIONS } from '@/lib/data/conditions'

type Fields = {
  name: string
  species: string
  sex: string
  breed: string
  birthdate: string
  weight_kg: string
  known_conditions: string
}

const SPECIES: [string, string][] = [
  ['dog', '🐶 Dog'],
  ['cat', '🐱 Cat'],
  ['bird', '🐦 Bird'],
  ['rabbit', '🐰 Rabbit'],
  ['reptile', '🦎 Reptile'],
  ['other', '🐾 Other'],
]

export function PetForm({ petId, initial }: { petId?: string; initial?: Partial<Fields> }) {
  const router = useRouter()
  const editing = !!petId
  const [form, setForm] = useState<Fields>({
    name: '',
    species: 'dog',
    sex: 'female',
    breed: '',
    birthdate: '',
    weight_kg: '',
    known_conditions: '',
    ...initial,
  })
  const [conditions, setConditions] = useState<string[]>(() =>
    (initial?.known_conditions ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function set<K extends keyof Fields>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function save() {
    if (!form.name.trim()) {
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

    const payload = {
      name: form.name.trim(),
      species: form.species || 'dog',
      sex: form.sex || null,
      breed: form.breed || null,
      birthdate: form.birthdate || null,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      known_conditions: conditions,
    }

    if (editing) {
      const { error } = await sb.from('pets').update(payload).eq('id', petId)
      setSaving(false)
      if (error) return setError(error.message)
      router.push(`/pets/${petId}`)
      router.refresh()
      return
    }

    const [{ data: profile }, { count }] = await Promise.all([
      sb.from('profiles').select('plan').eq('id', user.id).single(),
      sb.from('pets').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
    ])
    if (profile && count !== null && count >= maxPets(profile.plan)) {
      setSaving(false)
      return setError(`Your plan allows ${maxPets(profile.plan)} pet(s). Upgrade in Billing to add more.`)
    }

    const { data, error } = await sb
      .from('pets')
      .insert({ user_id: user.id, ...payload })
      .select('id')
      .single()
    setSaving(false)
    if (error) return setError(error.message)
    router.push(`/pets/${data.id}`)
  }

  const inputCls = 'mt-1 w-full rounded-xl border border-[#E7DECE] bg-white px-3 py-2.5'

  return (
    <div className="max-w-md space-y-5">
      <h1 className="font-display text-3xl tracking-tight">{editing ? 'Edit pet' : 'Add your pet'}</h1>

      <div className="space-y-4 rounded-3xl border border-[#E7DECE] bg-[#FFFDF8] p-5">
        <label className="block text-sm">
          <span style={{ color: '#5C5448' }}>Species</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {SPECIES.map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => set('species', val)}
                className="rounded-full border px-3 py-1.5 text-sm"
                style={{
                  borderColor: form.species === val ? '#1F6F5C' : '#E7DECE',
                  background: form.species === val ? '#1F6F5C' : 'white',
                  color: form.species === val ? 'white' : '#5C5448',
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        </label>

        <label className="block text-sm">
          <span style={{ color: '#5C5448' }}>Name</span>
          <input className={inputCls} placeholder="Bella" value={form.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className="block text-sm">
          <span style={{ color: '#5C5448' }}>Breed</span>
          <div className="mt-1">
            <Autocomplete
              value={form.breed}
              onChange={(v) => set('breed', v)}
              options={BREEDS[form.species] ?? []}
              placeholder="Start typing a breed…"
            />
          </div>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span style={{ color: '#5C5448' }}>Birthdate</span>
            <input type="date" className={inputCls} value={form.birthdate} onChange={(e) => set('birthdate', e.target.value)} />
          </label>
          <label className="block text-sm">
            <span style={{ color: '#5C5448' }}>Weight (kg)</span>
            <input type="number" className={inputCls} placeholder="12" value={form.weight_kg} onChange={(e) => set('weight_kg', e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          <span style={{ color: '#5C5448' }}>Sex</span>
          <select
            className="mt-1 w-full rounded-xl border border-[#E7DECE] bg-white px-3 py-2.5"
            value={form.sex}
            onChange={(e) => set('sex', e.target.value)}
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <label className="block text-sm">
          <span style={{ color: '#5C5448' }}>Known conditions</span>
          <div className="mt-1">
            <TagAutocomplete
              values={conditions}
              onChange={setConditions}
              options={CONDITIONS}
              placeholder="Type to search, Enter to add…"
            />
          </div>
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded-full px-4 py-3 font-semibold text-white disabled:opacity-50"
        style={{ background: '#1F6F5C' }}
      >
        {saving ? 'Saving…' : editing ? 'Save changes' : 'Save pet'}
      </button>
    </div>
  )
}
