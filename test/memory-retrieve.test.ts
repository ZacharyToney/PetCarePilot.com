import { describe, it, expect } from 'vitest'
import { assembleContext, type PetProfile } from '@/lib/memory/retrieve'

const pet: PetProfile = {
  name: 'Bella',
  species: 'dog',
  breed: 'Labrador',
  sex: 'female',
  neutered: true,
  birthdate: '2022-01-10',
  weight_kg: 28,
  known_conditions: ['mild hip dysplasia'],
}

describe('assembleContext', () => {
  it('includes profile facts, conditions, summary, and memories', () => {
    const ctx = assembleContext(pet, 'Prior mild limp resolved in 2 days.', [
      { content: 'Vaccines current as of 2026-01.', similarity: 0.9 },
    ])
    expect(ctx).toContain('Bella')
    expect(ctx).toContain('Labrador')
    expect(ctx).toContain('mild hip dysplasia')
    expect(ctx).toContain('Prior mild limp')
    expect(ctx).toContain('Vaccines current')
  })

  it('handles no memories and no summary gracefully', () => {
    const ctx = assembleContext(pet, '', [])
    expect(ctx).toContain('Bella')
    expect(ctx).toContain('no specific past records')
    expect(ctx).not.toContain('undefined')
    expect(ctx).not.toContain('HEALTH SUMMARY')
  })
})
