# PetCarePilot — Brand & Design Guide

> The single source of truth for how PetCarePilot looks, sounds, and feels. Every new
> page, asset, and ad should trace back to this doc. All values below are pulled from the
> live app, so the brand on paper matches the brand in production.

---

## 1. Brand essence

**PetCarePilot is the calm co-pilot for your pet's health.** An AI that actually knows
*your* pet — its breed, history, meds, past symptoms — and gives clear, reassuring
guidance the moment you're worried, 24/7.

**Personality:** warm · trustworthy · calm · modern (never childish). We are the steady,
knowledgeable friend at 2am, not a clinical chart and not a cartoon. We reassure first,
flag real emergencies instantly, and always point to a vet when it matters.

**One line:** *An AI that actually knows your pet.*
**Tagline:** *Your pet's care copilot.*

---

## 2. Logo

**Chosen mark: D1 — Pilot + Paw.** A teal paw whose lower pad opens into a pilot's wing,
with a compass/pen-nib at the center — "guidance + care, your pet's co-pilot." Generated with
Nano Banana Pro 2; the flat teal silhouette was keyed to a clean, recolorable matte.

**Asset files** (derived; masters archived in `docs/brand/source/`)
- `public/brand/logo-mark.png` — transparent teal mark (header/landing, square uses).
- `public/brand/logo-lockup.webp` — mark + "PetCarePilot" serif wordmark on cream (marketing/share).
- `public/brand/avatar.webp` — cream mark on a teal disc (round avatar).
- `app/icon.png` (512²) · `app/apple-icon.png` (180²) · `app/favicon.ico` (16/32/48) — cream mark
  on a full-bleed teal `#1F6F5C` tile (auto-served by Next.js file conventions).

**Usage rules**
- **App-side lockup:** the mark (`logo-mark.png`) + live Fraunces "PetCarePilot" text (header + footer),
  so the wordmark stays crisp and theme-consistent rather than baked into a raster.
- **Clear space:** padding around the mark ≥ the height of one paw toe-bean.
- **Minimum size:** mark legible at 24px; the favicon (teal tile + cream mark) is tuned for 16px.
- **Backgrounds:** teal-tile reversed mark for icons/avatars; teal mark on cream/off-white in the UI.
- **Variants on hand:** transparent mark · teal-tile icon · cream-on-teal avatar · wordmark lockup.
- **Don't:** recolor outside the palette, add gradients/drop-shadows, stretch, or place on busy photos.
- **Optional later:** vectorize the mark to SVG (needs potrace/Illustrator; not installed here) for
  infinitely crisp scaling — the matte is a clean 2-color silhouette, so it traces well.

---

## 3. Color palette

| Token | Hex | Role / where used |
|---|---|---|
| **Teal (primary)** | `#1F6F5C` | CTAs, logo bg, accents, links, "monitor" severity |
| **Amber (accent)** | `#D9853B` | Step numbers, accent bars, pricing CTA, sparks |
| **Ink (dark)** | `#15302B` | Headings, primary text |
| **Cream (page bg)** | `#FAF6EE` | Page + app background |
| **Card off-white** | `#FFFDF8` | Cards, hero panel, logo text on teal |
| **Body text** | `#5C5448` | Paragraphs, descriptions |
| **Muted gray** | `#8A8275` | Tertiary/small copy |
| **Legal gray** | `#A89F90` | Footer fine print |
| **Border** | `#E7DECE` | Card borders, dividers |
| **Light border** | `#EFE7D8` | Subtle inner dividers, chat bubbles |
| **Pale teal (soft)** | `#BFE3D3` | Atmospheric blob, soft highlights |
| **Soft sand (soft)** | `#F3D9BC` | Atmospheric blob, icon containers |

**Severity badge colors** (clinical, used only on triage cards):
- **Emergency** — red (`bg-red-50 / text-red-800 / border-red-300`)
- **See a vet soon** — amber (`bg-amber-50 / text-amber-800 / border-amber-300`)
- **Monitor at home** — blue (`bg-blue-50 / text-blue-800 / border-blue-300`)
- **General info** — stone (`bg-stone-50 / text-stone-700 / border-stone-300`)

**Rule:** brand surfaces use the warm palette (teal/amber/cream). Reserve red/blue strictly
for severity signaling so they stay meaningful.

---

## 4. Typography

| Role | Font | Weights | CSS var |
|---|---|---|---|
| **Display / headings** | **Fraunces** (high-contrast serif) | 400 · 500 · 600 · 700, incl. italic | `--font-display` |
| **Body / UI** | **Hanken Grotesk** (humanist sans) | 400–600 | `--font-sans` |

- **Scale in use:** hero `text-5xl` (h1) · section heads `text-2xl/3xl` · body `text-base/sm`.
- **Weight habits:** `font-semibold` for headings/buttons, `font-medium` for labels/nav, `font-bold` for inline emphasis ("never a diagnosis").
- **Signature treatment:** emphasis words set in **italic teal Fraunces** — e.g. "knows *your* pet." Use sparingly, one accent word per headline.

---

## 5. Iconography & emoji

- **Species set (forms & avatars):** 🐶 dog · 🐱 cat · 🐦 bird · 🐰 rabbit · 🦎 reptile · 🐾 other.
- **Concept emoji (landing value props):** 🧠 memory · ⚡ speed · 🛟 safety · ⌖ logo/compass.
- **When to use what:** emoji are fine for playful, friendly cues (forms, value-prop cards).
  For polished marketing art and the logo, use custom soft-flat illustration (see §6), not emoji.

---

## 6. Imagery style

**Soft modern flat illustration** — this is the house style for every generated asset.

- Semi-flat with **gentle soft shading** (not hard vector, not heavy 3D).
- **Rounded, organic shapes**; soft edges; friendly proportions.
- **Strict brand palette only** (§3). No neon, no harsh gradients.
- **Generous negative space**; gentle soft shadows; optional soft atmospheric blobs.
- Mood: **calm, caring, reassuring** — premium, never juvenile or cartoonish.

This paragraph is the reusable **Style Block** appended to every prompt in `image-prompts.md`.

---

## 7. UI tokens

- **Radius:** `0.625rem` base (inputs) · `1.5–1.75rem` cards (`rounded-2xl`) · `rounded-full` buttons & badges.
- **Shadows (named):**
  - CTA on teal — `0 12px 30px -10px rgba(31,111,92,0.6)` (teal-tinted lift).
  - Card — `0 30px 60px -25px rgba(21,48,43,0.35)` (soft ink-tinted depth).
- **Atmosphere:** soft radial blobs (pale teal top-left, soft sand top-right) behind hero content.
- **Motion:** `pcp-rise` (staggered entrance, ~0.8s) and `pcp-float` (±10px loop, ~7s). Buttons lift `-translate-y-0.5` on hover. Always respect `prefers-reduced-motion`.

---

## 8. Voice & tone

- **Warm, brief, personal.** Talk like a knowledgeable friend texting, not a clinical report.
- **Reassure first**, then guide: watch at home / call the vet / rush in.
- **Never a diagnosis.** Always point to a vet when it matters; never prescribe meds or doses.
- **No em dashes or en dashes.** Use commas, or "to" for ranges ("24 to 48 hours").
- No markdown artifacts, no "As an AI," no "It's important to note."
- **Examples:** "Worried something's off? Ask PetCarePilot." · "First check free · No credit card · Cancel anytime." · "It answers in the context of *your* pet's history."

---

## 9. Do / Don't

**Do**
- Anchor every color to a token in §3.
- Lead with warmth and reassurance; keep clinical color (red/blue) for severity only.
- Use one italic-teal accent word per headline.
- Keep generous whitespace and soft, rounded shapes.

**Don't**
- Introduce off-palette colors, gradients, or neon.
- Make pets cartoonish/juvenile or use stocky clinical photography.
- Crowd layouts; over-animate; use em dashes in copy.
- Place the logo on busy backgrounds or recolor it.
