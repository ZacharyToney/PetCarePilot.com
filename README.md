# PetCarePilot

> **Archived.** PetCarePilot ran at petcarepilot.com in 2026 and has been shut down. The domain now
> redirects here. The code is published as-is for anyone curious about how it was built.

![PetCarePilot](app/opengraph-image.jpg)

**An AI pet-health companion.** Owners ask "is my pet okay?" (in text, with photos, or both) and get a
structured triage answer: severity, reasoning, home care, what to watch for, and questions to ask
the vet. Every answer is grounded in a **persistent, per-pet memory** that builds up over time,
covering breed, age, weight, meds, conditions, and every past check.

It was a solo build that went from an empty folder to production in a few days. It had a
subscription paywall, ad pixels, server-side conversion tracking, and transactional email.

## What it did

- **Triage chat per pet.** A router decides whether a message is casual chat or a health concern.
  Health concerns get a structured `TriageResult` (`emergency` / `vet_soon` / `monitor` / `info`),
  which is rendered as a card and saved to the pet's timeline.
- **Photo understanding.** Up to 4 photos per message. They are moderated first, then described by
  a vision model, and the description is fed into the structured triage call.
- **Per-pet memory (RAG).** Each health event writes a short memory note, embedded with
  `text-embedding-3-small` into `pgvector`. Each triage retrieves the most relevant past notes and a
  rolling LLM-written pet summary, then assembles them into the prompt context.
- **Deterministic safety net.** A regex rule set (`lib/triage/emergency-rules.ts`) flags red-flag
  symptoms such as toxin ingestion, breathing trouble, bloat and seizures. A rule match forces
  severity to `emergency` no matter what the model says.
- **Model fallback.** The primary model goes through Vercel AI Gateway. On any error the call is
  retried once on a different provider.
- **Pets, meds and reminders.** Pet profiles with breed, condition and med autocomplete. A daily
  cron puts "med due" events on the timeline and sends trial-ending emails.
- **Freemium billing.** The first triage is free, then a Stripe Checkout subscription (monthly or
  annual) with a trial. The Customer Portal handles management, and a webhook drives entitlements.
- **Growth plumbing.** GA4, Meta Pixel and TikTok pixel in the browser. Server-side Meta Conversions
  API and GA4 Measurement Protocol, deduped by event ID. First-touch UTM attribution is stored per
  lead. See [`docs/analytics-events.md`](docs/analytics-events.md).
- **Abuse protection.** Cloudflare Turnstile on sign-in and the contact form, Sightengine text and
  image moderation, per-pet rate limiting, and a contact-form honeypot.

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|magic link| SA[Supabase Auth]
  U --> N[Next.js 16 App Router<br/>on Vercel]
  N -->|RLS client| DB[(Supabase Postgres<br/>+ pgvector)]
  N -->|signed URLs| ST[(Supabase Storage<br/>private pet-photos)]
  N --> MOD[Sightengine<br/>moderation]
  N --> GW[Vercel AI Gateway]
  GW --> M1[Claude Haiku<br/>triage / vision / summary]
  GW --> M2[GPT-4.1 mini<br/>fallback]
  GW --> E[text-embedding-3-small]
  N --> S[Stripe Checkout + Portal]
  S -->|webhook| N
  N --> R[Resend email]
  C[Vercel Cron] --> N
  N --> CAPI[Meta CAPI / GA4 MP]
```

### Triage request flow (`app/api/triage/route.ts`)

1. Auth check, pet ownership check (RLS), rate limit (8 messages per minute per pet), entitlement
   check (`lib/billing/entitlements.ts`).
2. Moderate the text and any photos (`lib/moderation/sightengine.ts`).
3. `runChatTurn` (`lib/triage/respond.ts`) routes the message to chat or triage.
4. `runTriage` (`lib/triage/triage.ts`) runs:
   - emergency regex,
   - vector and summary context retrieval (`lib/memory/retrieve.ts` → `match_pet_memories` SQL
     function),
   - photo description,
   - `generateObject` with the Zod schema (`lib/triage/schema.ts`),
   - the safety override,
   - prose cleanup,
   - recording the health event and memory, then refreshing the pet summary.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui (Base UI), lucide icons |
| Auth / DB / files | Supabase: magic-link auth, Postgres with Row Level Security, pgvector, Storage |
| AI | AI SDK + Vercel AI Gateway (Anthropic primary, OpenAI fallback and embeddings) |
| Payments | Stripe Checkout, Customer Portal, webhooks |
| Email | Resend, plus branded Supabase auth templates in `docs/brand/supabase-emails/` |
| Observability | Sentry, Vercel Analytics, Speed Insights |
| Tests | Vitest |

## Repo map

```
app/                  routes (marketing pages, (app)/ signed-in area, api/ route handlers)
  api/triage/         triage + chat endpoint, paginated message history
  api/stripe/         checkout, portal, webhook
  api/cron/reminders  daily med-reminder / trial-ending sweep
components/           client components (triage chat, result card, pet forms, pixels, Turnstile)
lib/
  ai/                 model registry (gateway strings) + embeddings
  triage/             router, triage pipeline, Zod schema, emergency rules
  memory/             write / retrieve / summarize per-pet memory
  billing/            Stripe client + entitlement logic
  analytics/          GA4 MP, Meta CAPI, event names, attribution
  moderation/         Sightengine wrapper
  supabase/           server, browser and service-role clients
supabase/migrations/  full schema, RLS policies, pgvector function, storage policies
scripts/              one-off setup (Stripe products and webhook), smoke tests, admin delete-user
docs/                 brand assets, analytics event reference, original build plan
test/                 Vitest unit tests
```

## Running it locally

You'd need your own Supabase project, Stripe account and AI Gateway key. Nothing here points at
live infrastructure any more.

```bash
pnpm install
cp .env.example .env.local      # fill in the keys you have; most integrations are env-gated
# apply supabase/migrations/*.sql to your Supabase project (SQL editor or `supabase db push`)
pnpm dev                        # http://localhost:3000
pnpm test                       # unit tests
pnpm typecheck
```

## Known issues / what I'd fix next

These were never fixed before the shutdown and are left here on purpose:

- **RLS is too permissive on billing columns.** In `0001_init_schema.sql`, the `profiles` and
  `usage_counters` policies are `for all`. A signed-in user could therefore use the public anon key
  to update their own `plan` / `subscription_status` or reset their `triage_count`. Those
  tables should be select-only for users, and billing and usage writes should go only through the
  service role (webhook and triage route). `triage_messages` similarly shouldn't allow user
  deletes, because the rate limit counts those rows.
- `/api/attribution` accepts unauthenticated upserts keyed by email. It is write-only, but it
  should be rate-limited.

## Disclaimer

PetCarePilot provided guidance and education, **not** veterinary diagnosis or treatment. In an
emergency, contact an emergency veterinarian immediately.

## License

[MIT](LICENSE)
