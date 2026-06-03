import { describe, it, expect } from 'vitest'
import { classifyText, classifyImage } from '@/lib/moderation/sightengine'

describe('classifyText', () => {
  it('passes benign health text', () => {
    const benign = { status: 'success', moderation_classes: { sexual: 0, discriminatory: 0, insulting: 0, violent: 0, toxic: 0.01, 'self-harm': 0 } }
    expect(classifyText(benign).ok).toBe(true)
  })

  it('flags abusive text via toxic threshold', () => {
    const abusive = { status: 'success', moderation_classes: { sexual: 0.02, discriminatory: 0.03, insulting: 0.71, violent: 0.65, toxic: 0.87, 'self-harm': 0 } }
    const r = classifyText(abusive)
    expect(r.ok).toBe(false)
    expect(r.reasons).toContain('toxic')
  })

  it('does not over-flag a graphic but legitimate symptom description', () => {
    // "my dog is bleeding a lot" tends to score low on the ml abuse classes
    const symptom = { status: 'success', moderation_classes: { sexual: 0, discriminatory: 0, insulting: 0.1, violent: 0.2, toxic: 0.15, 'self-harm': 0 } }
    expect(classifyText(symptom).ok).toBe(true)
  })
})

describe('classifyImage', () => {
  const safe = {
    status: 'success',
    nudity: { sexual_activity: 0.001, sexual_display: 0.001, erotica: 0.001, very_suggestive: 0.001, none: 0.99 },
    gore: { prob: 0.001 },
    offensive: { prob: 0.001 },
    violence: { prob: 0.001 },
    weapon: { classes: { firearm: 0.001, knife: 0.001 } },
    'self-harm': { prob: 0.001 },
    recreational_drug: { prob: 0.001 },
  }

  it('passes a safe pet photo', () => {
    expect(classifyImage(safe).ok).toBe(true)
  })

  it('flags explicit nudity', () => {
    const r = classifyImage({ ...safe, nudity: { sexual_activity: 0.92, none: 0.05 } })
    expect(r.ok).toBe(false)
    expect(r.reasons).toContain('nudity')
  })

  it('flags gore', () => {
    expect(classifyImage({ ...safe, gore: { prob: 0.88 } }).reasons).toContain('gore')
  })

  it('flags a weapon via class scores', () => {
    expect(classifyImage({ ...safe, weapon: { classes: { firearm: 0.81, knife: 0.01 } } }).reasons).toContain('weapon')
  })
})
