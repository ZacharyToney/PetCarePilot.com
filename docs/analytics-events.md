# PetCarePilot — conversion events (for campaign setup)

What fires, where, and to which platform. Use this to pick optimization events and build
custom conversions in Meta Events Manager + GA4.

Implementation: `lib/analytics/events.ts` (registry), `lib/analytics.ts` (browser `track()`),
`lib/analytics/capi.ts` (Meta Conversions API), `lib/analytics/ga.ts` (GA4 Measurement Protocol).

## The funnel

| Funnel moment | Meta Pixel (browser) | Meta CAPI (server) | GA4 | Value | Fires for |
|---|---|---|---|---|---|
| Submitted email to sign in/up | `Lead` | — | `generate_lead` | — | everyone who enters an email |
| Account created (1st dashboard visit) | `CompleteRegistration` | `CompleteRegistration` *(deduped)* | `sign_up` | — | every new account |
| Ran an AI triage | `Triage` *(custom)* | — | `triage_completed` | — | anyone who gets a triage result |
| Hit the paywall | `PaywallShown` *(custom)* | — | `paywall_shown` | — | free users out of free checks |
| Clicked "Start free trial" | `InitiateCheckout` | — | `begin_checkout` | $9.99 / $79 | checkout intent |
| **Free trial started** (card captured) | `StartTrial` | `StartTrial` *(deduped)* | `start_trial` | $9.99 / $79 | start of 7-day trial |
| **Trial → PAID** (first charge) | — | `Subscribe` **+** `Purchase` | `purchase` | $9.99 / $79 | trial converts to paid |

Values: monthly = `$9.99`, annual = `$79`, currency `USD`.

## Key behaviors

- **Standard vs custom (Meta):** `Lead`, `CompleteRegistration`, `InitiateCheckout`, `StartTrial`,
  `Subscribe`, `Purchase` are Meta **standard events** — selectable directly as a campaign optimization
  event. `Triage` and `PaywallShown` are **custom** events — to optimize on them, create a Custom
  Conversion in Events Manager.
- **Deduplication:** `CompleteRegistration` and `StartTrial` fire from BOTH the browser pixel and CAPI with a
  shared `event_id`, so Meta counts each once. (`Subscribe`/`Purchase` are CAPI-only.)
- **Paid conversion is server-only + delayed:** it happens ~7 days after the trial, in the Stripe webhook,
  with no browser present — so it's sent via CAPI/Measurement Protocol matched on the hashed email. This is
  why CAPI matters; a browser-only pixel would miss it.
- **Cross-browser/ad resilience:** ad click identifiers (`fbc`/`fbp`/`_ga` + UTMs) are captured at email
  submit and persisted by email (`lead_attribution`), so server conversions carry them even though the
  magic link opens in a different browser.

## Recommended campaign setup

**Meta:**
- Prospecting (cold): optimize for `Lead` or `CompleteRegistration` (enough early volume to exit learning).
- Mid-funnel / once you have data: optimize for `StartTrial`.
- Value/ROAS + retargeting: optimize/measure on `Purchase` (or `Subscribe`) — both carry the $ value.
- Build a Custom Conversion on `Triage` if you want to optimize for "engaged" users.

**GA4 (Admin → Events → mark as Key Event):** `sign_up`, `start_trial`, `purchase`. `purchase` carries
revenue (`value` + `currency` + `transaction_id`).

## Gating — these must be set or events won't flow
- **Meta pixel** (`NEXT_PUBLIC_META_PIXEL_ID`): browser events. *(Live.)*
- **Meta CAPI** (`META_CAPI_ACCESS_TOKEN`, Vercel): server events `CompleteRegistration`/`StartTrial`/
  `Subscribe`/`Purchase`. Turn on Automatic Advanced Matching in Events Manager; validate in Test Events.
- **GA4 server** (`GA_API_SECRET`, Vercel Prod+Preview): `sign_up`/`start_trial`/`purchase`. Until set, GA
  only receives the client events (`generate_lead`/`triage_completed`/`paywall_shown`/`begin_checkout`).
