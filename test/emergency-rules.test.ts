import { describe, it, expect } from 'vitest'
import { detectEmergency } from '@/lib/triage/emergency-rules'

describe('detectEmergency', () => {
  it('flags bloat / distended abdomen', () => {
    const r = detectEmergency('my dog has a swollen hard belly and is retching but nothing comes up')
    expect(r.isEmergency).toBe(true)
    expect(r.matched).toContain('bloat')
  })

  it('flags difficulty breathing', () => {
    expect(detectEmergency('she is struggling to breathe and gums look blue').isEmergency).toBe(true)
  })

  it('flags toxin ingestion', () => {
    expect(detectEmergency('he ate chocolate and xylitol gum').isEmergency).toBe(true)
  })

  it('flags seizure', () => {
    expect(detectEmergency('having a seizure right now').isEmergency).toBe(true)
  })

  it('flags urinary blockage', () => {
    expect(detectEmergency('my cat is straining in the litter box and cannot pee').isEmergency).toBe(true)
  })

  it('does not flag a mild limp', () => {
    const r = detectEmergency('slight limp on back leg after a long walk, eating normally')
    expect(r.isEmergency).toBe(false)
    expect(r.matched).toHaveLength(0)
  })
})
