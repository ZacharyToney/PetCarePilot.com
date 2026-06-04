# PetCarePilot — Nano Banana Pro 2 Prompt Kit

Ready-to-paste prompts for generating the full PetCarePilot asset kit with **Nano Banana
Pro 2** (Google Gemini Pro image model). Pairs with `branding.md`.

---

## How to use this kit

1. **Paste a prompt**, then **append the Style Block** below (keeps the whole set cohesive).
2. **Set the aspect ratio** listed with each prompt.
3. **Set resolution to 2K–4K** for logos/icons (you'll downscale to the final sizes), 1K–2K for page art.
4. **Reuse the chosen logo as a reference image** when generating the app icon, OG image, and
   spot art — Nano Banana Pro 2 supports reference images, and this keeps everything on-brand.
5. **Logos/icons:** generate on a **flat solid background** (cream or teal). Don't rely on the
   model for transparency — key out the flat background afterward, or vectorize to SVG.
6. **Iterate:** if text renders poorly, regenerate or set the text as an overlay in design tools.
   If colors drift, re-paste the exact hexes from the Style Block and say "use ONLY these colors."

---

## Style Block — append to EVERY prompt

> Brand: PetCarePilot, a warm, trustworthy AI pet-health companion. Style: soft modern flat
> illustration (semi-flat with gentle soft shading), rounded organic shapes, clean and friendly,
> premium and calm, never childish or cartoonish. Strict palette only: cream `#FAF6EE`, deep teal
> `#1F6F5C`, warm amber `#D9853B`, dark ink `#15302B`, off-white `#FFFDF8`, warm gray `#5C5448`,
> soft accents pale teal `#BFE3D3` and soft sand `#F3D9BC`. Generous negative space, gentle soft
> shadows, no harsh gradients, no neon, no busy background, no watermark. Reassuring, caring mood.

---

## A. Logo — three directions (generate all, then pick one)

For each direction also render: a **reversed** (white/off-white mark on teal `#1F6F5C`) and a
**single-color mono** version (all ink `#15302B`). All on a **flat solid background**.

### D1 · Pilot + Paw mark

**Icon (1:1):**
> Minimalist flat vector app-logo icon: a single pet paw print whose central pad subtly doubles as
> a navigation compass needle / a soft pilot's wing, conveying guidance and care. One deep teal
> `#1F6F5C` mark centered on a flat cream `#FAF6EE` square, generous even padding, geometric and
> balanced, soft rounded edges, crisp and legible at small sizes, no text, no gradient.

**Horizontal lockup (16:9):**
> Horizontal logo lockup: the paw-compass icon on the left, and to its right the wordmark
> "PetCarePilot" in an elegant high-contrast serif (Fraunces style), color ink `#15302B`, on a flat
> cream `#FAF6EE` background. Balanced spacing, optically aligned, professional, no tagline.

### D2 · Friendly mascot

**Icon — dog (1:1):**
> Simple friendly mascot logo: the head of a calm, kind-eyed mixed-breed dog with soft floppy ears,
> drawn as a clean rounded flat illustration in deep teal `#1F6F5C` with off-white `#FFFDF8`
> highlights and a small warm amber `#D9853B` collar tag shaped like a tiny compass. Centered on a
> flat cream `#FAF6EE` background, gentle reassuring expression, modern and premium (not juvenile),
> legible at app-icon size, no text.

**Icon — cat variant (1:1):** same prompt, replace "mixed-breed dog with soft floppy ears" with
"short-haired cat with upright ears."

**Horizontal lockup (16:9):**
> The mascot head on the left, wordmark "PetCarePilot" on the right in an elegant high-contrast serif
> (Fraunces style), ink `#15302B`, flat cream background, balanced spacing, no tagline.

### D3 · Wordmark-led

**Wordmark (16:9):**
> Elegant wordmark logo "PetCarePilot" set in a high-contrast serif typeface (Fraunces style), color
> deep ink `#15302B` on a flat cream `#FAF6EE` background, with one subtle abstract mark: a small deep
> teal `#1F6F5C` paw-dot accenting the letter "i" (or as a trailing period after the name). Premium,
> generous negative space, perfectly kerned, no other graphics.

**Variants:** mono (all ink) and reversed (off-white text + teal paw-dot on teal `#1F6F5C`).

---

## B. App icon / favicon (derive from the chosen mark)

**App icon (1:1, render 1024²):**
> Polished mobile app icon, rounded-square format: the chosen PetCarePilot mark centered on a deep
> teal `#1F6F5C` field (or cream `#FAF6EE` field with a teal mark — make both), soft even inner
> padding, crisp and instantly legible at tiny sizes, flat, no text, no gradient.

**Export to:** `icon.png` (512²) → `app/icon.png` · `apple-icon.png` (180²) → `app/apple-icon.png`
· `favicon.ico` (16/32/48) → `app/favicon.ico`.

---

## C. OG / social share image (16:9 → 1200×630)

> Social share banner, landscape. LEFT HALF: a small eyebrow label "PETCAREPILOT" in teal `#1F6F5C`,
> all caps, wide letter-spacing; below it the headline "An AI that actually knows your pet" in an
> elegant high-contrast serif (Fraunces style), color ink `#15302B`, with the word "your" in italic
> teal; below that a short amber `#D9853B` rounded pill accent bar; then the subhead "Instant
> is-my-pet-okay triage · first check free" in warm gray `#5C5448` sans-serif. RIGHT HALF: a soft
> flat illustration of a happy dog and cat sitting together. Cream `#FAF6EE` background, brand palette,
> balanced generous margins.

**Note:** in-image text can render imperfectly. If so, keep the existing pixel-perfect code OG
(`app/opengraph-image.tsx`) and use just the generated **right-side dog+cat illustration** as art.

---

## D. Landing hero illustration

**Hero (16:9):**
> Warm soft flat hero illustration for a website: a cozy at-home scene of a relaxed person sitting on
> a couch with their dog and cat, calmly glancing at a phone that shows a gentle health check.
> Conveys reassurance and calm. Rounded organic shapes, soft shadows, brand palette. Leave clear
> empty negative space across the LEFT THIRD for a headline overlay. Friendly, trustworthy, premium.

**Mobile variant (9:16):** same scene, vertical composition, clear negative space at the TOP for a headline.

---

## E. Feature-card illustrations (×3, 1:1 ~1024² — match the live 🧠 / ⚡ / 🛟 cards)

**E1 · Remembers your pet:**
> Soft flat spot illustration: a private pet "memory" — a rounded profile card with a gentle
> heart-and-brain motif at its center, and small simple icons (paw, bone, pill, calendar) softly
> orbiting it, suggesting a memory that grows over time. Centered, simple, brand palette.

**E2 · Answers in seconds, 24/7:**
> Soft flat spot illustration: a friendly phone chat bubble giving calm reassurance about a pet, with
> a small crescent moon (for 2am) and a warm amber `#D9853B` spark (for "instant"). Peaceful,
> reassuring late-night feel. Centered, simple, brand palette.

**E3 · Catches the scary stuff:**
> Soft flat spot illustration: a gentle teal `#1F6F5C` shield or lifebuoy softly protecting a small
> pet, with a calmly-handled red-flag alert and a warm amber `#D9853B` ring. Safe and reassuring, not
> alarming. Centered, simple, brand palette.

---

## F. How-it-works spot illustrations (×3, 1:1 — steps 01 / 02 / 03)

**F1 · Add your pet:**
> Soft flat spot illustration: creating a simple pet profile on a phone (name, breed, a friendly pet
> photo). Light, welcoming, brand palette, lots of whitespace.

**F2 · Ask anything:**
> Soft flat spot illustration: a pet owner snapping a photo of / describing a small worry about their
> pet on a phone, getting calm guidance. Brand palette, simple, reassuring.

**F3 · It grows with you:**
> Soft flat spot illustration: a softly rising sparkline and gentle sparkles beside a happy pet and a
> growing health record/timeline, conveying answers that get sharper over time. Brand palette, simple.

---

## G. Avatars + empty states

**G1 · Companion avatar set (1:1, 512²):**
> A small set of round, friendly flat avatars for an AI pet-care companion (the "co-pilot"): variations
> like a teal paw badge, a warm animal silhouette, and a compass-paw. Simple, legible at small sizes,
> on cream `#FAF6EE` or teal `#1F6F5C` circular backgrounds, brand palette.
> *(Used as the assistant avatar in `components/triage-chat.tsx`.)*

**G2 · Empty timeline (1:1 or 4:3):**
> Soft, friendly empty-state illustration: a calm pet sleeping peacefully on a cushion with a few
> gentle floating dots, conveying "nothing to report yet." Lots of whitespace, brand palette.

**G3 · Empty pets (1:1 or 4:3):**
> Inviting empty-state illustration: a cozy empty pet bed with a soft paw motif, conveying "add your
> first pet." Warm, simple, lots of whitespace, brand palette.

---

## Sizes & filetypes

| Asset | Generate | Final file(s) | Format | Placement |
|---|---|---|---|---|
| Logo (full lockup) | 4K, flat bg | `logo.svg` (vectorize) + `logo.png` | SVG + PNG | `public/brand/` |
| Logo icon-only | 2K | `logo-mark.svg` / `.png` | SVG + PNG | `public/brand/` |
| App icon | 1024² | `icon.png` (512²) | PNG | `app/icon.png` |
| Apple icon | 1024² | `apple-icon.png` (180²) | PNG | `app/apple-icon.png` |
| Favicon | 1024² | `favicon.ico` (16/32/48) | ICO | `app/favicon.ico` |
| OG image | 1200×630 | `opengraph-image.png` | PNG | static fallback / `public/brand/` |
| Hero | 16:9 + 9:16 | `hero.png`, `hero-mobile.png` | PNG/WebP | `public/brand/` |
| Feature ×3 | 1024² | `feature-memory|speed|safety.png` | PNG/WebP | `public/brand/features/` |
| How-it-works ×3 | 1024² | `step-1|2|3.png` | PNG/WebP | `public/brand/steps/` |
| Avatars / empty | 512² | `avatar-*.png`, `empty-*.png` | PNG/WebP | `public/brand/` |

---

## Production notes

- **Vectorize the final logo** (SVG vectorizer / Illustrator) so it stays crisp at any size in the
  app; keep a high-res PNG fallback. Generate logos/icons on a **flat solid background** and key it
  out — don't depend on model transparency.
- **Cohesion:** append the Style Block to every prompt. Once the logo is chosen, pass it as a
  **reference image** when generating the app icon, OG, and spot art so the whole set matches.
- **Text in images:** fine for the wordmark and OG, but verify legibility. The live OG generator is
  already pixel-perfect, so prefer generated art there as decoration only.
- **Performance:** convert page imagery to **WebP** before adding it to `public/`.
- **Accessibility:** when you wire art into the app, give every image meaningful `alt` text.
