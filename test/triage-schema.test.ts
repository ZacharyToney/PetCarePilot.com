import { describe, it, expect } from 'vitest'
import { TriageResult } from '@/lib/triage/schema'

describe('TriageResult schema', () => {
  it('accepts a well-formed result', () => {
    const ok = TriageResult.safeParse({
      severity: 'monitor',
      headline: 'Likely a minor muscle strain',
      reasoning: 'Bella is 4, no prior joint issues; mild limp after exercise often resolves.',
      homeCare: ['Rest 24-48h', 'Limit jumping'],
      watchFor: ['Limp worsening', 'Refusing food'],
      vetQuestions: ['Should we x-ray if not improved in 3 days?'],
      memoryNote: 'Mild left-hind limp after long walk on 2026-06-03; monitoring.',
    })
    expect(ok.success).toBe(true)
  })

  it('defaults the optional list fields to empty arrays', () => {
    const parsed = TriageResult.parse({
      severity: 'info',
      headline: 'General guidance',
      reasoning: 'No specific concern.',
      memoryNote: 'Owner asked a general question.',
    })
    expect(parsed.homeCare).toEqual([])
    expect(parsed.watchFor).toEqual([])
    expect(parsed.vetQuestions).toEqual([])
  })

  it('rejects an invalid severity', () => {
    expect(
      TriageResult.safeParse({ severity: 'doom', headline: 'x', reasoning: 'x', memoryNote: 'x' }).success,
    ).toBe(false)
  })
})
