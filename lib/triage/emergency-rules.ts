export interface EmergencyResult {
  isEmergency: boolean
  matched: string[]
}

// Each rule: a category key + regexes indicating a life-threatening sign.
// Deterministic safety net that runs BEFORE the model and can override it.
const RULES: { key: string; patterns: RegExp[] }[] = [
  {
    key: 'bloat',
    patterns: [
      /bloat/i,
      /(swollen|distended|hard).{0,15}(belly|abdomen|stomach)/i,
      /retch(ing)?.{0,20}nothing/i,
      /unproductive (vomit|retch)/i,
    ],
  },
  {
    key: 'breathing',
    patterns: [
      /(can'?t|cannot|struggl|difficulty|labored|trouble).{0,15}breath/i,
      /blue (gums|tongue)/i,
      /choking/i,
      /gasping/i,
    ],
  },
  {
    key: 'toxin',
    patterns: [
      /\b(xylitol|antifreeze|rat poison|rodenticide)\b/i,
      /ate.{0,20}(chocolate|grapes|raisins|onion|lily|lilies|ibuprofen|tylenol|advil|marijuana|weed|edible)/i,
      /(poison|toxic).{0,15}(ate|ingest|swallow)/i,
    ],
  },
  {
    key: 'seizure',
    patterns: [/seizure/i, /convuls/i, /(twitching|shaking) uncontrollab/i],
  },
  {
    key: 'collapse',
    patterns: [/collaps/i, /unconscious/i, /won'?t wake/i, /unresponsive/i, /passed out/i],
  },
  {
    key: 'bleeding',
    patterns: [/bleeding (won'?t stop|heavily|profusely)/i, /(lots of|severe|heavy) blood/i],
  },
  {
    key: 'urinary-block',
    patterns: [
      /(can'?t|cannot|straining to|unable to) (pee|urinate)/i,
      /blocked.{0,10}(pee|urinat)/i,
      /(crying|straining).{0,15}litter/i,
    ],
  },
  {
    key: 'heatstroke',
    patterns: [/heat ?stroke/i, /(overheat|too hot).{0,15}(collaps|pant)/i],
  },
  {
    key: 'trauma',
    patterns: [/hit by (a )?car/i, /fell from/i, /attacked by/i],
  },
]

export function detectEmergency(text: string): EmergencyResult {
  const matched = RULES.filter((r) => r.patterns.some((p) => p.test(text))).map((r) => r.key)
  return { isEmergency: matched.length > 0, matched }
}
