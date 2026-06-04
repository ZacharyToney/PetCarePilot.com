// Weight is stored canonically in kilograms (weight_kg) so triage/AI context stays
// consistent; each pet also remembers the unit the owner prefers to see (weight_unit).
export type WeightUnit = 'kg' | 'lb'

export const KG_PER_LB = 0.45359237

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

// Convert a value the owner typed (in their unit) to canonical kilograms. Kept at 2 dp so
// a value entered in lb round-trips back to the same lb display (no visible drift).
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? Math.round(value * KG_PER_LB * 100) / 100 : Math.round(value * 100) / 100
}

// Convert canonical kilograms back to the owner's unit for display/editing.
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'lb' ? round1(kg / KG_PER_LB) : round1(kg)
}

export function formatWeight(kg: number, unit: string | null | undefined): string {
  const u: WeightUnit = unit === 'lb' ? 'lb' : 'kg'
  return `${fromKg(kg, u)} ${u}`
}

// Default the unit from the visitor's locale: imperial regions (US, Liberia, Myanmar)
// default to pounds, everyone else to kilograms. Client-only (uses navigator).
const IMPERIAL_REGIONS = new Set(['US', 'LR', 'MM'])
export function detectWeightUnit(): WeightUnit {
  try {
    const lang = navigator.language || 'en-US'
    const region = new Intl.Locale(lang).maximize().region
    if (region) return IMPERIAL_REGIONS.has(region) ? 'lb' : 'kg'
    return lang.toLowerCase().startsWith('en-us') ? 'lb' : 'kg'
  } catch {
    return 'lb'
  }
}
