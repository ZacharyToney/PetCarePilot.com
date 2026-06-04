// Each pet gets a stable, friendly "care companion" name so the assistant feels
// personal. Deterministic from the pet id (no DB column needed) so it never changes.
const NAMES = [
  'Remy', 'Sage', 'Frankie', 'Wren', 'Quinn', 'Marlowe', 'Robin', 'Juno',
  'Pax', 'Indigo', 'Sunny', 'Otis', 'Hazel', 'Theo', 'Nova', 'Cleo',
  'Milo', 'Iris', 'Felix', 'Dot', 'Arlo', 'Maple', 'Reese', 'Bodhi',
]

export function companionName(petId: string): string {
  let h = 0
  for (let i = 0; i < petId.length; i++) h = (h * 31 + petId.charCodeAt(i)) >>> 0
  return NAMES[h % NAMES.length]
}
