'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'
import { maxPets } from '@/lib/billing/entitlements'
import { Autocomplete, TagAutocomplete } from '@/components/autocomplete'
import { BREEDS } from '@/lib/data/breeds'
import { CONDITIONS } from '@/lib/data/conditions'
import { detectWeightUnit, fromKg, toKg, type WeightUnit } from '@/lib/units'

type Fields = {
  name: string
  species: string
  sex: string
  breed: string
  birthdate: string
  // `weight` is the value shown in the chosen `weight_unit`; we store canonical kg on save.
  weight: string
  weight_unit: WeightUnit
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
    weight: '',
    weight_unit: 'lb', // SSR-safe default; refined from locale for new pets in the effect below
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

  // For a brand-new pet, default the unit from the visitor's locale (US → lb). Editing keeps
  // the pet's saved unit. Runs once post-mount (navigator isn't available during SSR).
  useEffect(() => {
    if (!editing && !initial?.weight_unit) set('weight_unit', detectWeightUnit())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function set<K extends keyof Fields>(k: K, v: Fields[K]) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  // Toggle lb/kg, converting any value already typed so the number stays meaningful.
  function setUnit(unit: WeightUnit) {
    setForm((f) => {
      if (f.weight_unit === unit) return f
      const n = Number(f.weight)
      const weight = f.weight && !Number.isNaN(n) ? String(fromKg(toKg(n, f.weight_unit), unit)) : f.weight
      return { ...f, weight_unit: unit, weight }
    })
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
      weight_kg: form.weight ? toKg(Number(form.weight), form.weight_unit) : null,
      weight_unit: form.weight_unit,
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span style={{ color: '#5C5448' }}>Birthdate</span>
            <input type="date" className={`${inputCls} min-w-0 appearance-none`} value={form.birthdate} onChange={(e) => set('birthdate', e.target.value)} />
          </label>
          <div className="block text-sm">
            <div className="flex items-center justify-between">
              <span style={{ color: '#5C5448' }}>Weight</span>
              <div className="flex overflow-hidden rounded-full border border-[#E7DECE]">
                {(['lb', 'kg'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className="px-2.5 py-0.5 text-xs font-medium"
                    style={{
                      background: form.weight_unit === u ? '#1F6F5C' : 'white',
                      color: form.weight_unit === u ? 'white' : '#5C5448',
                    }}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              className={inputCls}
              placeholder={form.weight_unit === 'lb' ? '26' : '12'}
              value={form.weight}
              onChange={(e) => set('weight', e.target.value)}
            />
          </div>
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
