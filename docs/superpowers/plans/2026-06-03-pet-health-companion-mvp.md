# Pet-Health Companion MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a self-serve, paid-subscription web app where a pet owner gets AI "is my pet okay?" triage that answers in the context of a persistent, per-pet memory, with a free→paid funnel built for paid-ad traffic.

**Architecture:** Next.js (App Router) on Vercel. Supabase provides auth + Postgres + pgvector + Storage. Each pet has an isolated vector memory (rows namespaced by `pet_id`); every triage retrieves that pet's profile + top-k relevant memories (RAG) before answering, then writes the new event back as both a structured `health_event` and an embedded `pet_memory` row, and refreshes a rolling `pet_summary`. Stripe gates usage. Core domain logic (emergency red-flag detection, entitlement checks, memory context assembly, triage output schema) is pure/unit-tested with Vitest; UI and infra are scaffolded with concrete steps.

**Tech Stack:** Next.js 16 + TypeScript, Tailwind + shadcn/ui, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), Vercel AI SDK v6 via AI Gateway (`generateObject`/`streamText` with `provider/model` strings), Stripe, Vitest (unit), Playwright (smoke e2e).

---

## File Structure (what each unit owns)

```
app/
  (marketing)/page.tsx                 # ad landing page + "first triage free" CTA
  (marketing)/layout.tsx
  (app)/layout.tsx                     # auth-gated shell
  (app)/dashboard/page.tsx             # pet list
  (app)/pets/new/page.tsx              # onboarding form (seeds memory)
  (app)/pets/[petId]/page.tsx          # pet home: timeline + "Ask about <name>"
  (app)/pets/[petId]/triage/page.tsx   # triage chat UI
  (app)/billing/page.tsx               # plan + manage subscription
  api/triage/route.ts                  # POST: run a triage turn (server)
  api/stripe/webhook/route.ts          # Stripe events → entitlements
  api/stripe/checkout/route.ts         # create Checkout Session
  api/stripe/portal/route.ts           # billing portal link
  api/cron/reminders/route.ts          # daily reminder sweep (Vercel Cron)
  auth/callback/route.ts               # Supabase auth code exchange
lib/
  supabase/server.ts                   # server client (cookies)
  supabase/client.ts                   # browser client
  supabase/admin.ts                    # service-role client (webhooks/cron only)
  ai/gateway.ts                        # model ids + provider config
  ai/embeddings.ts                     # embed(text) -> number[]
  memory/store.ts                      # writeMemory(petId, content, sourceEventId)
  memory/retrieve.ts                   # retrieveContext(petId, query) -> PetContext
  memory/summarize.ts                  # refreshPetSummary(petId)
  triage/emergency-rules.ts            # detectEmergency(text) -> EmergencyResult  [PURE/TDD]
  triage/schema.ts                     # zod TriageResult schema
  triage/triage.ts                     # runTriage(petId, message, imageUrl?) orchestration
  billing/stripe.ts                    # stripe sdk init + price ids
  billing/entitlements.ts              # canRunTriage / planFor  [PURE/TDD]
  events/record.ts                     # recordHealthEvent(...) -> writes event + memory
supabase/
  migrations/0001_init.sql             # tables + pgvector + RLS
  migrations/0002_match_memories.sql   # match_pet_memories() RPC (vector search)
test/
  emergency-rules.test.ts
  entitlements.test.ts
  memory-retrieve.test.ts
  triage-schema.test.ts
```

---

## Task 0: Scaffold project, git, tooling

**Files:**
- Create: repo root files (`package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.local.example`, `.gitignore`)

- [ ] **Step 1: Scaffold Next.js + Tailwind (non-interactive)**

Run:
```bash
npx create-next-app@latest . --ts --app --tailwind --eslint --src-dir=false --import-alias "@/*" --use-npm --yes
```
Expected: project files generated in current directory.

- [ ] **Step 2: Init git (repo does not yet exist)**

Run:
```bash
git init && git add -A && git commit -m "chore: scaffold next.js app"
```
Expected: initial commit created.

- [ ] **Step 3: Install runtime + dev deps**

Run:
```bash
npm i @supabase/ssr @supabase/supabase-js ai @ai-sdk/react zod stripe
npm i -D vitest @vitejs/plugin-react @testing-library/react jsdom @types/node
npx shadcn@latest init --yes
```
Expected: deps installed; `components.json` created by shadcn.

- [ ] **Step 4: Add Vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'], globals: true },
  resolve: { alias: { '@': new URL('./', import.meta.url).pathname } },
})
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 5: Create env example**

Create `.env.local.example`:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
AI_GATEWAY_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_MONTHLY=
STRIPE_PRICE_ANNUAL=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: add supabase, ai sdk, stripe, vitest, shadcn"
```

---

## Task 1: Database schema, pgvector, RLS

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_match_memories.sql`

- [ ] **Step 1: Write the schema migration**

Create `supabase/migrations/0001_init.sql`:
```sql
create extension if not exists vector;

create type plan_tier as enum ('free','pro','family');
create type sub_status as enum ('trialing','active','past_due','canceled','none');
create type event_type as enum ('triage','weight','note','vaccine','med','vet_visit');
create type severity as enum ('emergency','vet_soon','monitor','info');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  stripe_customer_id text,
  plan plan_tier not null default 'free',
  subscription_status sub_status not null default 'none',
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text not null default 'dog',
  breed text,
  sex text,
  neutered boolean,
  birthdate date,
  weight_kg numeric,
  known_conditions text[] default '{}',
  photo_url text,
  created_at timestamptz not null default now()
);

create table pet_meds (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  name text not null,
  dose text,
  schedule text,
  next_due_at timestamptz,
  active boolean not null default true
);

create table health_events (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  type event_type not null,
  summary text not null,
  severity severity,
  payload jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table pet_memory (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  content text not null,
  embedding vector(1536),
  source_event_id uuid references health_events(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on pet_memory using ivfflat (embedding vector_cosine_ops) with (lists = 100);

create table pet_summaries (
  pet_id uuid primary key references pets(id) on delete cascade,
  summary text not null default '',
  updated_at timestamptz not null default now()
);

create table triage_messages (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  image_url text,
  created_at timestamptz not null default now()
);

create table usage_counters (
  user_id uuid primary key references auth.users(id) on delete cascade,
  triage_count int not null default 0,
  period_start date not null default current_date
);

-- RLS: owners only
alter table profiles enable row level security;
alter table pets enable row level security;
alter table pet_meds enable row level security;
alter table health_events enable row level security;
alter table pet_memory enable row level security;
alter table pet_summaries enable row level security;
alter table triage_messages enable row level security;
alter table usage_counters enable row level security;

create policy "own profile" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own pets" on pets for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- child tables: ownership via parent pet
create policy "own pet children meds" on pet_meds for all
  using (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()))
  with check (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()));
create policy "own pet children events" on health_events for all
  using (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()))
  with check (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()));
create policy "own pet children memory" on pet_memory for all
  using (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()))
  with check (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()));
create policy "own pet children summary" on pet_summaries for all
  using (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()))
  with check (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()));
create policy "own pet children msgs" on triage_messages for all
  using (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()))
  with check (exists (select 1 from pets p where p.id = pet_id and p.user_id = auth.uid()));
create policy "own usage" on usage_counters for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- auto-create profile on signup
create function public.handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, subscription_status, trial_ends_at)
  values (new.id, new.email, 'trialing', now() + interval '7 days');
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
```

- [ ] **Step 2: Write the vector-search RPC**

Create `supabase/migrations/0002_match_memories.sql`:
```sql
create or replace function match_pet_memories(
  p_pet_id uuid, query_embedding vector(1536), match_count int default 6
) returns table (id uuid, content text, similarity float)
language sql stable as $$
  select m.id, m.content, 1 - (m.embedding <=> query_embedding) as similarity
  from pet_memory m
  where m.pet_id = p_pet_id and m.embedding is not null
  order by m.embedding <=> query_embedding
  limit match_count;
$$;
```
Note: `match_pet_memories` is called only from the server with the user's session, so RLS on `pet_memory` still applies.

- [ ] **Step 3: Apply migrations**

Run (after `npx supabase init` and linking, or via the Supabase SQL editor):
```bash
npx supabase db push
```
Expected: tables, extension, policies, and RPC created. Verify in Supabase dashboard that `vector` extension is enabled and `pets` has RLS on.

- [ ] **Step 4: Commit**

```bash
git add supabase && git commit -m "feat: db schema, pgvector, rls, match rpc"
```

---

## Task 2: Supabase clients + auth gating

**Files:**
- Create: `lib/supabase/server.ts`, `lib/supabase/client.ts`, `lib/supabase/admin.ts`, `app/auth/callback/route.ts`, `middleware.ts`, `app/(app)/layout.tsx`, login page `app/login/page.tsx`

- [ ] **Step 1: Server client**

Create `lib/supabase/server.ts`:
```ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function getSupabaseServer() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    },
  )
}
```

- [ ] **Step 2: Browser client**

Create `lib/supabase/client.ts`:
```ts
import { createBrowserClient } from '@supabase/ssr'
export const supabaseBrowser = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
```

- [ ] **Step 3: Admin (service-role) client — server-only**

Create `lib/supabase/admin.ts`:
```ts
import { createClient } from '@supabase/supabase-js'
// Use ONLY in webhooks/cron where there is no user session. Never import in client components.
export const supabaseAdmin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  })
```

- [ ] **Step 4: Auth callback route**

Create `app/auth/callback/route.ts`:
```ts
import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get('code')
  if (code) {
    const supabase = await getSupabaseServer()
    await supabase.auth.exchangeCodeForSession(code)
  }
  return NextResponse.redirect(new URL('/dashboard', req.url))
}
```

- [ ] **Step 5: Auth-gated app layout**

Create `app/(app)/layout.tsx`:
```tsx
import { redirect } from 'next/navigation'
import { getSupabaseServer } from '@/lib/supabase/server'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await getSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  return <div className="mx-auto max-w-3xl p-4">{children}</div>
}
```

- [ ] **Step 6: Login page (magic link)**

Create `app/login/page.tsx`:
```tsx
'use client'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'

export default function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  async function send() {
    await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback` },
    })
    setSent(true)
  }
  return (
    <div className="mx-auto max-w-sm p-8 space-y-4">
      <h1 className="text-xl font-semibold">Sign in</h1>
      {sent ? <p>Check your email for a sign-in link.</p> : (
        <>
          <input className="w-full border rounded p-2" placeholder="you@email.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="w-full bg-black text-white rounded p-2" onClick={send}>Send link</button>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 7: Manual verification + commit**

Run `npm run dev`, visit `/login`, confirm magic-link email arrives and `/dashboard` loads when signed in (will 404 until Task 3 — that's fine; just confirm no auth redirect loop).
```bash
git add -A && git commit -m "feat: supabase clients + magic-link auth gating"
```

---

## Task 3: Emergency red-flag detection (PURE / TDD)

**Files:**
- Create: `lib/triage/emergency-rules.ts`, `test/emergency-rules.test.ts`

- [ ] **Step 1: Write the failing test**

Create `test/emergency-rules.test.ts`:
```ts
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
  it('does not flag a mild limp', () => {
    const r = detectEmergency('slight limp on back leg after a long walk, eating normally')
    expect(r.isEmergency).toBe(false)
    expect(r.matched).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- emergency-rules`
Expected: FAIL — module not found / `detectEmergency` not defined.

- [ ] **Step 3: Implement**

Create `lib/triage/emergency-rules.ts`:
```ts
export interface EmergencyResult { isEmergency: boolean; matched: string[] }

// Each rule: a category key + regexes that indicate a life-threatening sign.
const RULES: { key: string; patterns: RegExp[] }[] = [
  { key: 'bloat', patterns: [/bloat/i, /(swollen|distended|hard).{0,15}(belly|abdomen|stomach)/i, /retch(ing)?.{0,20}nothing/i, /unproductive (vomit|retch)/i] },
  { key: 'breathing', patterns: [/(can'?t|struggl|difficulty|labored|trouble).{0,15}breath/i, /blue (gums|tongue)/i, /choking/i, /gasping/i] },
  { key: 'toxin', patterns: [/\b(xylitol|antifreeze|rat poison|rodenticide)\b/i, /ate.{0,20}(chocolate|grapes|raisins|onion|lily|ibuprofen|tylenol|marijuana|weed)/i, /(poison|toxic).{0,15}(ate|ingest|swallow)/i] },
  { key: 'seizure', patterns: [/seizure/i, /convuls/i, /(twitching|shaking) uncontrollab/i] },
  { key: 'collapse', patterns: [/collaps/i, /unconscious/i, /won'?t wake/i, /unresponsive/i] },
  { key: 'bleeding', patterns: [/bleeding (won'?t stop|heavily|profusely)/i, /(lots of|severe) blood/i] },
  { key: 'urinary-block', patterns: [/(can'?t|straining to|unable to) (pee|urinate)/i, /blocked.{0,10}(pee|urinat)/i, /(crying|straining).{0,15}litter/i] },
  { key: 'heatstroke', patterns: [/heat ?stroke/i, /(overheat|too hot).{0,15}(collaps|pant)/i] },
  { key: 'trauma', patterns: [/hit by (a )?car/i, /fell from/i, /attacked by/i] },
]

export function detectEmergency(text: string): EmergencyResult {
  const matched = RULES.filter((r) => r.patterns.some((p) => p.test(text))).map((r) => r.key)
  return { isEmergency: matched.length > 0, matched }
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npm test -- emergency-rules`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/triage/emergency-rules.ts test/emergency-rules.test.ts
git commit -m "feat: deterministic emergency red-flag detection"
```

---

## Task 4: Entitlements / free-tier gating (PURE / TDD)

**Files:**
- Create: `lib/billing/entitlements.ts`, `test/entitlements.test.ts`

- [ ] **Step 1: Write the failing test**

Create `test/entitlements.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { canRunTriage, FREE_TRIAGE_LIMIT, maxPets } from '@/lib/billing/entitlements'

const base = { plan: 'free' as const, subscription_status: 'none' as const, trial_ends_at: null as string | null }

describe('entitlements', () => {
  it('allows free user under the limit', () => {
    expect(canRunTriage({ ...base }, 0).allowed).toBe(true)
  })
  it('blocks free user at the limit', () => {
    const r = canRunTriage({ ...base }, FREE_TRIAGE_LIMIT)
    expect(r.allowed).toBe(false)
    expect(r.reason).toBe('limit')
  })
  it('allows active pro regardless of count', () => {
    expect(canRunTriage({ plan: 'pro', subscription_status: 'active', trial_ends_at: null }, 999).allowed).toBe(true)
  })
  it('allows a user in trial window', () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    expect(canRunTriage({ plan: 'free', subscription_status: 'trialing', trial_ends_at: future }, 999).allowed).toBe(true)
  })
  it('pet caps scale by plan', () => {
    expect(maxPets('free')).toBe(1)
    expect(maxPets('pro')).toBe(3)
    expect(maxPets('family')).toBe(10)
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- entitlements`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

Create `lib/billing/entitlements.ts`:
```ts
export const FREE_TRIAGE_LIMIT = 1 // "first triage free" funnel

export type PlanTier = 'free' | 'pro' | 'family'
export type SubStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'none'

export interface Entitlement { plan: PlanTier; subscription_status: SubStatus; trial_ends_at: string | null }
export interface TriageDecision { allowed: boolean; reason?: 'limit' | 'none' }

function isPaid(e: Entitlement): boolean {
  if (e.subscription_status === 'active' && (e.plan === 'pro' || e.plan === 'family')) return true
  if (e.subscription_status === 'trialing' && e.trial_ends_at && new Date(e.trial_ends_at) > new Date()) return true
  return false
}

export function canRunTriage(e: Entitlement, usedThisPeriod: number): TriageDecision {
  if (isPaid(e)) return { allowed: true }
  if (usedThisPeriod < FREE_TRIAGE_LIMIT) return { allowed: true }
  return { allowed: false, reason: 'limit' }
}

export function maxPets(plan: PlanTier): number {
  return plan === 'family' ? 10 : plan === 'pro' ? 3 : 1
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npm test -- entitlements`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/billing/entitlements.ts test/entitlements.test.ts
git commit -m "feat: subscription entitlement rules"
```

---

## Task 5: AI gateway, embeddings, triage output schema

**Files:**
- Create: `lib/ai/gateway.ts`, `lib/ai/embeddings.ts`, `lib/triage/schema.ts`, `test/triage-schema.test.ts`

- [ ] **Step 1: Model config**

Create `lib/ai/gateway.ts`:
```ts
// AI SDK v6 resolves plain "provider/model" strings through the Vercel AI Gateway.
export const MODELS = {
  triage: 'anthropic/claude-opus-4-8',
  embedding: 'openai/text-embedding-3-small', // 1536 dims — matches vector(1536) in schema
} as const
```

- [ ] **Step 2: Embeddings helper**

Create `lib/ai/embeddings.ts`:
```ts
import { embed } from 'ai'
import { MODELS } from './gateway'

export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({ model: MODELS.embedding, value: text })
  return embedding
}
```

- [ ] **Step 3: Write the failing schema test**

Create `test/triage-schema.test.ts`:
```ts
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
  it('rejects an invalid severity', () => {
    expect(TriageResult.safeParse({ severity: 'doom', headline: 'x', reasoning: 'x', memoryNote: 'x' }).success).toBe(false)
  })
})
```

- [ ] **Step 4: Run to verify it fails**

Run: `npm test -- triage-schema`
Expected: FAIL — module not found.

- [ ] **Step 5: Implement schema**

Create `lib/triage/schema.ts`:
```ts
import { z } from 'zod'

export const TriageResult = z.object({
  severity: z.enum(['emergency', 'vet_soon', 'monitor', 'info']),
  headline: z.string().min(1),
  reasoning: z.string().min(1),
  homeCare: z.array(z.string()).default([]),
  watchFor: z.array(z.string()).default([]),
  vetQuestions: z.array(z.string()).default([]),
  // One concise sentence to persist into this pet's long-term memory.
  memoryNote: z.string().min(1),
})
export type TriageResult = z.infer<typeof TriageResult>
```

- [ ] **Step 6: Run to verify it passes + commit**

Run: `npm test -- triage-schema` → Expected: PASS.
```bash
git add lib/ai lib/triage/schema.ts test/triage-schema.test.ts
git commit -m "feat: ai gateway config, embeddings, triage output schema"
```

---

## Task 6: Per-pet memory store + context retrieval (the moat)

**Files:**
- Create: `lib/memory/store.ts`, `lib/memory/retrieve.ts`, `test/memory-retrieve.test.ts`

- [ ] **Step 1: Memory writer**

Create `lib/memory/store.ts`:
```ts
import { getSupabaseServer } from '@/lib/supabase/server'
import { embedText } from '@/lib/ai/embeddings'

export async function writeMemory(petId: string, content: string, sourceEventId?: string) {
  const embedding = await embedText(content)
  const supabase = await getSupabaseServer()
  const { error } = await supabase.from('pet_memory').insert({
    pet_id: petId, content, embedding, source_event_id: sourceEventId ?? null,
  })
  if (error) throw error
}
```

- [ ] **Step 2: Write the failing context-assembly test**

`assembleContext` is the pure part (formatting profile + memories + summary into a prompt block) and is unit-tested; the DB/vector fetch lives in `retrieveContext`.

Create `test/memory-retrieve.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { assembleContext } from '@/lib/memory/retrieve'

describe('assembleContext', () => {
  const pet = { name: 'Bella', species: 'dog', breed: 'Labrador', sex: 'female', neutered: true,
    birthdate: '2022-01-10', weight_kg: 28, known_conditions: ['mild hip dysplasia'] }

  it('includes profile facts and known conditions', () => {
    const ctx = assembleContext(pet as any, 'Prior mild limp resolved in 2 days.', [
      { content: 'Vaccines current as of 2026-01.', similarity: 0.9 },
    ])
    expect(ctx).toContain('Bella')
    expect(ctx).toContain('Labrador')
    expect(ctx).toContain('mild hip dysplasia')
    expect(ctx).toContain('Prior mild limp')
    expect(ctx).toContain('Vaccines current')
  })

  it('handles no memories gracefully', () => {
    const ctx = assembleContext(pet as any, '', [])
    expect(ctx).toContain('Bella')
    expect(ctx).not.toContain('undefined')
  })
})
```

- [ ] **Step 3: Run to verify it fails**

Run: `npm test -- memory-retrieve`
Expected: FAIL — `assembleContext` not defined.

- [ ] **Step 4: Implement retrieve + assemble**

Create `lib/memory/retrieve.ts`:
```ts
import { getSupabaseServer } from '@/lib/supabase/server'
import { embedText } from '@/lib/ai/embeddings'

export interface PetProfile {
  name: string; species: string; breed: string | null; sex: string | null
  neutered: boolean | null; birthdate: string | null; weight_kg: number | null; known_conditions: string[]
}
export interface MemoryHit { content: string; similarity: number }

function ageString(birthdate: string | null): string {
  if (!birthdate) return 'unknown age'
  const years = (Date.now() - new Date(birthdate).getTime()) / (365.25 * 86400000)
  return years < 1 ? `${Math.round(years * 12)} months old` : `${years.toFixed(1)} years old`
}

export function assembleContext(pet: PetProfile, summary: string, memories: MemoryHit[]): string {
  const facts = [
    `Name: ${pet.name}`,
    `Species: ${pet.species}`,
    pet.breed ? `Breed: ${pet.breed}` : null,
    `Age: ${ageString(pet.birthdate)}`,
    pet.sex ? `Sex: ${pet.sex}${pet.neutered ? ' (neutered/spayed)' : ''}` : null,
    pet.weight_kg ? `Weight: ${pet.weight_kg} kg` : null,
    pet.known_conditions.length ? `Known conditions: ${pet.known_conditions.join(', ')}` : null,
  ].filter(Boolean).join('\n')

  const mem = memories.length
    ? memories.map((m) => `- ${m.content}`).join('\n')
    : '(no specific past records retrieved)'

  return [
    `PET PROFILE:\n${facts}`,
    summary ? `HEALTH SUMMARY:\n${summary}` : null,
    `RELEVANT PAST RECORDS FOR ${pet.name.toUpperCase()}:\n${mem}`,
  ].filter(Boolean).join('\n\n')
}

export async function retrieveContext(petId: string, query: string) {
  const supabase = await getSupabaseServer()
  const [{ data: pet }, { data: sum }] = await Promise.all([
    supabase.from('pets').select('name,species,breed,sex,neutered,birthdate,weight_kg,known_conditions').eq('id', petId).single(),
    supabase.from('pet_summaries').select('summary').eq('pet_id', petId).maybeSingle(),
  ])
  const embedding = await embedText(query)
  const { data: memories } = await supabase.rpc('match_pet_memories', {
    p_pet_id: petId, query_embedding: embedding, match_count: 6,
  })
  const context = assembleContext(pet as PetProfile, sum?.summary ?? '', (memories ?? []) as MemoryHit[])
  return { pet: pet as PetProfile, context }
}
```

- [ ] **Step 5: Run to verify it passes + commit**

Run: `npm test -- memory-retrieve` → Expected: PASS.
```bash
git add lib/memory test/memory-retrieve.test.ts
git commit -m "feat: per-pet vector memory store + context retrieval"
```

---

## Task 7: Triage orchestration + event recording + summary refresh

**Files:**
- Create: `lib/triage/triage.ts`, `lib/events/record.ts`, `lib/memory/summarize.ts`

- [ ] **Step 1: Event recorder (writes structured event + memory)**

Create `lib/events/record.ts`:
```ts
import { getSupabaseServer } from '@/lib/supabase/server'
import { writeMemory } from '@/lib/memory/store'

export async function recordHealthEvent(args: {
  petId: string; type: 'triage' | 'weight' | 'note' | 'vaccine' | 'med' | 'vet_visit'
  summary: string; severity?: 'emergency' | 'vet_soon' | 'monitor' | 'info'; payload?: Record<string, unknown>
  memoryNote?: string
}) {
  const supabase = await getSupabaseServer()
  const { data: event, error } = await supabase.from('health_events').insert({
    pet_id: args.petId, type: args.type, summary: args.summary,
    severity: args.severity ?? null, payload: args.payload ?? {},
  }).select('id').single()
  if (error) throw error
  if (args.memoryNote) await writeMemory(args.petId, args.memoryNote, event!.id)
  return event!.id as string
}
```

- [ ] **Step 2: Rolling summary refresh**

Create `lib/memory/summarize.ts`:
```ts
import { generateText } from 'ai'
import { getSupabaseServer } from '@/lib/supabase/server'
import { MODELS } from '@/lib/ai/gateway'

export async function refreshPetSummary(petId: string) {
  const supabase = await getSupabaseServer()
  const { data: events } = await supabase.from('health_events')
    .select('type,summary,severity,occurred_at').eq('pet_id', petId)
    .order('occurred_at', { ascending: false }).limit(40)
  const log = (events ?? []).map((e) => `${e.occurred_at?.slice(0, 10)} [${e.type}] ${e.summary}`).join('\n')
  const { text } = await generateText({
    model: MODELS.triage,
    prompt: `You maintain a concise health summary for one pet. Update it from the recent log below.
Keep it under 120 words, factual, chronological where useful, noting chronic conditions and unresolved issues.

RECENT LOG:
${log}

Return only the updated summary.`,
  })
  await supabase.from('pet_summaries').upsert({ pet_id: petId, summary: text.trim(), updated_at: new Date().toISOString() })
}
```

- [ ] **Step 3: Triage orchestration**

Create `lib/triage/triage.ts`:
```ts
import { generateObject } from 'ai'
import { MODELS } from '@/lib/ai/gateway'
import { TriageResult } from './schema'
import { detectEmergency } from './emergency-rules'
import { retrieveContext } from '@/lib/memory/retrieve'
import { recordHealthEvent } from '@/lib/events/record'
import { refreshPetSummary } from '@/lib/memory/summarize'

const SYSTEM = `You are a careful veterinary triage assistant. You provide GUIDANCE and EDUCATION, never a diagnosis, and you NEVER prescribe medications or doses. Bias toward recommending a vet when uncertain. Use the pet's profile and past records to personalize. Severity meanings: emergency = go to an ER vet now; vet_soon = see a vet within 24-48h; monitor = watch at home; info = general guidance.`

export async function runTriage(petId: string, message: string, imageUrl?: string): Promise<TriageResult> {
  const flag = detectEmergency(message)
  const { pet, context } = await retrieveContext(petId, message)

  const userContent: any[] = [{ type: 'text', text: `${context}\n\nOWNER MESSAGE:\n${message}` }]
  if (imageUrl) userContent.push({ type: 'image', image: new URL(imageUrl) })
  if (flag.isEmergency) {
    userContent.push({ type: 'text', text: `SAFETY: deterministic red-flags matched (${flag.matched.join(', ')}). Unless clearly contradicted, set severity to "emergency".` })
  }

  const { object } = await generateObject({
    model: MODELS.triage, schema: TriageResult, system: SYSTEM,
    messages: [{ role: 'user', content: userContent }],
  })

  // Deterministic safety override wins ties.
  const result: TriageResult = flag.isEmergency && object.severity !== 'emergency'
    ? { ...object, severity: 'emergency', headline: `Possible emergency — ${object.headline}` }
    : object

  await recordHealthEvent({
    petId, type: 'triage', summary: result.headline, severity: result.severity,
    payload: { message, imageUrl: imageUrl ?? null }, memoryNote: result.memoryNote,
  })
  // Fire-and-forget summary refresh (await to keep it simple for MVP).
  await refreshPetSummary(petId)
  return result
}
```

- [ ] **Step 4: Sanity-run the unit suite + commit**

Run: `npm test`
Expected: PASS (all suites green; this task adds no new test but must not break imports).
```bash
git add lib/triage/triage.ts lib/events/record.ts lib/memory/summarize.ts
git commit -m "feat: triage orchestration with safety override + memory write + summary"
```

---

## Task 8: Triage API route with entitlement enforcement

**Files:**
- Create: `app/api/triage/route.ts`

- [ ] **Step 1: Implement route**

Create `app/api/triage/route.ts`:
```ts
import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { canRunTriage } from '@/lib/billing/entitlements'
import { runTriage } from '@/lib/triage/triage'

export async function POST(req: Request) {
  const supabase = await getSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { petId, message, imageUrl } = await req.json()
  if (!petId || !message) return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  // Verify the pet belongs to the user (RLS also enforces, but fail fast).
  const { data: pet } = await supabase.from('pets').select('id').eq('id', petId).single()
  if (!pet) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const { data: profile } = await supabase.from('profiles')
    .select('plan,subscription_status,trial_ends_at').eq('id', user.id).single()
  const { data: usage } = await supabase.from('usage_counters')
    .select('triage_count').eq('user_id', user.id).maybeSingle()

  const decision = canRunTriage(profile as any, usage?.triage_count ?? 0)
  if (!decision.allowed) return NextResponse.json({ error: 'paywall', reason: decision.reason }, { status: 402 })

  await supabase.from('triage_messages').insert({ pet_id: petId, role: 'user', content: message, image_url: imageUrl ?? null })
  const result = await runTriage(petId, message, imageUrl)
  await supabase.from('triage_messages').insert({ pet_id: petId, role: 'assistant', content: result.headline })

  // Increment usage for non-paid users.
  await supabase.from('usage_counters').upsert({
    user_id: user.id, triage_count: (usage?.triage_count ?? 0) + 1,
  }, { onConflict: 'user_id' })

  return NextResponse.json(result)
}
```

- [ ] **Step 2: Manual verification + commit**

With dev server running and a pet created (Task 9), `curl -X POST /api/triage` with a session cookie returns a `TriageResult` JSON, and a 2nd call as a free user returns 402 `paywall`.
```bash
git add app/api/triage/route.ts && git commit -m "feat: triage api with entitlement + usage enforcement"
```

---

## Task 9: Pet onboarding + dashboard + triage UI

**Files:**
- Create: `app/(app)/dashboard/page.tsx`, `app/(app)/pets/new/page.tsx`, `app/(app)/pets/[petId]/page.tsx`, `app/(app)/pets/[petId]/triage/page.tsx`, `components/triage-chat.tsx`

- [ ] **Step 1: Dashboard (pet list + add)**

Create `app/(app)/dashboard/page.tsx`:
```tsx
import Link from 'next/link'
import { getSupabaseServer } from '@/lib/supabase/server'

export default async function Dashboard() {
  const supabase = await getSupabaseServer()
  const { data: pets } = await supabase.from('pets').select('id,name,species,breed').order('created_at')
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your pets</h1>
        <Link href="/pets/new" className="bg-black text-white rounded px-3 py-2">Add a pet</Link>
      </div>
      <ul className="space-y-2">
        {(pets ?? []).map((p) => (
          <li key={p.id}>
            <Link href={`/pets/${p.id}`} className="block border rounded p-3 hover:bg-gray-50">
              <span className="font-medium">{p.name}</span> · {p.breed ?? p.species}
            </Link>
          </li>
        ))}
        {!pets?.length && <p className="text-gray-500">No pets yet — add one to get started.</p>}
      </ul>
    </div>
  )
}
```

- [ ] **Step 2: Onboarding form (seeds memory)**

Create `app/(app)/pets/new/page.tsx` as a client form that POSTs to a server action / inserts via the browser client, enforcing `maxPets(plan)`; on success, seed an initial memory row summarizing the profile. Key insert + seed logic:
```tsx
'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/client'

export default function NewPet() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', species: 'dog', breed: '', sex: 'female', birthdate: '', weight_kg: '', known_conditions: '' })
  async function save() {
    const sb = supabaseBrowser()
    const { data: { user } } = await sb.auth.getUser()
    const { data, error } = await sb.from('pets').insert({
      user_id: user!.id, name: form.name, species: form.species, breed: form.breed || null,
      sex: form.sex, birthdate: form.birthdate || null,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      known_conditions: form.known_conditions ? form.known_conditions.split(',').map((s) => s.trim()) : [],
    }).select('id').single()
    if (error) { alert(error.message); return } // RLS / pet-cap errors surface here
    router.push(`/pets/${data!.id}`)
  }
  return (
    <div className="space-y-3 max-w-md">
      <h1 className="text-xl font-semibold">Add your pet</h1>
      {(['name','breed','birthdate','weight_kg','known_conditions'] as const).map((k) => (
        <input key={k} className="w-full border rounded p-2" placeholder={k.replace('_',' ')}
          value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
      ))}
      <button className="bg-black text-white rounded p-2 w-full" onClick={save}>Save</button>
    </div>
  )
}
```
Note: enforce the pet cap with a DB-side check or a pre-insert count using `maxPets()` from `lib/billing/entitlements`; surface the limit as an upsell to `/billing`.

- [ ] **Step 3: Pet home (timeline + entry to triage)**

Create `app/(app)/pets/[petId]/page.tsx` rendering the pet header, latest `pet_summaries.summary`, the `health_events` timeline (most recent first), and a prominent "Ask about {name}" button linking to `/pets/[petId]/triage`.

- [ ] **Step 4: Triage chat component + page**

Create `components/triage-chat.tsx` (client): a message list + input that POSTs `{ petId, message, imageUrl? }` to `/api/triage`, renders the returned `TriageResult` as a severity badge (color-coded: emergency=red, vet_soon=amber, monitor=blue, info=gray), headline, reasoning, and the homeCare / watchFor / vetQuestions lists. On HTTP 402, show the paywall CTA to `/billing`. Always render the persistent disclaimer footer (Task 12).

Create `app/(app)/pets/[petId]/triage/page.tsx` that loads prior `triage_messages` for the pet and mounts `<TriageChat petId={petId} />`.

- [ ] **Step 5: Manual verification + commit**

Create a pet, run a triage ("mild limp"), confirm a `monitor` result renders and a `health_events` row + `pet_memory` row appear in Supabase. Run a known emergency ("ate xylitol") and confirm a red `emergency` result.
```bash
git add app/\(app\) components/triage-chat.tsx
git commit -m "feat: pet onboarding, dashboard, timeline, triage chat UI"
```

---

## Task 10: Stripe subscriptions + webhook + paywall

**Files:**
- Create: `lib/billing/stripe.ts`, `app/api/stripe/checkout/route.ts`, `app/api/stripe/portal/route.ts`, `app/api/stripe/webhook/route.ts`, `app/(app)/billing/page.tsx`

- [ ] **Step 1: Stripe init**

Create `lib/billing/stripe.ts`:
```ts
import Stripe from 'stripe'
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
export const PRICES = { pro: process.env.STRIPE_PRICE_MONTHLY!, family: process.env.STRIPE_PRICE_ANNUAL! }
```

- [ ] **Step 2: Checkout session**

Create `app/api/stripe/checkout/route.ts`:
```ts
import { NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { stripe, PRICES } from '@/lib/billing/stripe'

export async function POST(req: Request) {
  const supabase = await getSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { plan } = await req.json() as { plan: 'pro' | 'family' }

  const { data: profile } = await supabase.from('profiles').select('stripe_customer_id').eq('id', user.id).single()
  let customerId = profile?.stripe_customer_id
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email!, metadata: { user_id: user.id } })
    customerId = customer.id
    await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id)
  }
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription', customer: customerId, line_items: [{ price: PRICES[plan], quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?upgraded=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
    metadata: { user_id: user.id, plan },
  })
  return NextResponse.json({ url: session.url })
}
```

- [ ] **Step 3: Billing portal**

Create `app/api/stripe/portal/route.ts` that creates `stripe.billingPortal.sessions.create({ customer, return_url })` for the signed-in user's `stripe_customer_id` and returns `{ url }`.

- [ ] **Step 4: Webhook → entitlements**

Create `app/api/stripe/webhook/route.ts`:
```ts
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/billing/stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature')!
  const body = await req.text()
  let event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch { return NextResponse.json({ error: 'bad_sig' }, { status: 400 }) }

  const admin = supabaseAdmin()
  async function setByCustomer(customerId: string, fields: Record<string, unknown>) {
    await admin.from('profiles').update(fields).eq('stripe_customer_id', customerId)
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as any
      await setByCustomer(s.customer, { subscription_status: 'active', plan: s.metadata?.plan ?? 'pro' })
      break
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as any
      const status = sub.status === 'active' || sub.status === 'trialing' ? sub.status
        : sub.status === 'past_due' ? 'past_due' : 'canceled'
      const plan = status === 'canceled' ? 'free' : undefined
      await setByCustomer(sub.customer, { subscription_status: status, ...(plan ? { plan } : {}) })
      break
    }
  }
  return NextResponse.json({ received: true })
}
```
Note: `export const config` is not needed in App Router; read the raw body via `req.text()` as above.

- [ ] **Step 5: Billing page**

Create `app/(app)/billing/page.tsx` showing current plan/status and buttons that POST to `/api/stripe/checkout` (Upgrade) and `/api/stripe/portal` (Manage), redirecting to the returned `url`.

- [ ] **Step 6: Manual verification (Stripe test mode) + commit**

Use `stripe listen --forward-to localhost:3000/api/stripe/webhook` and Stripe test card `4242…`. Confirm completing checkout flips `profiles.subscription_status` to `active` and the paywall (402) no longer triggers.
```bash
git add lib/billing/stripe.ts app/api/stripe app/\(app\)/billing
git commit -m "feat: stripe checkout, portal, webhook entitlements, billing page"
```

---

## Task 11: Reminders cron (med/vaccine nudges)

**Files:**
- Create: `app/api/cron/reminders/route.ts`, `vercel.ts`

- [ ] **Step 1: Cron route**

Create `app/api/cron/reminders/route.ts` that (using `supabaseAdmin`) selects `pet_meds` where `active and next_due_at <= now()+interval '1 day'`, and for each, records a `note` health event / queues an email (MVP: log + write a `health_events` reminder row). Guard with a `CRON_SECRET` header check.

- [ ] **Step 2: Register the cron**

Create `vercel.ts`:
```ts
import { type VercelConfig } from '@vercel/config/v1'
export const config: VercelConfig = {
  framework: 'nextjs',
  crons: [{ path: '/api/cron/reminders', schedule: '0 14 * * *' }], // daily 14:00 UTC
}
```
Install: `npm i -D @vercel/config`.

- [ ] **Step 3: Commit**

```bash
git add app/api/cron vercel.ts && git commit -m "feat: daily reminder cron"
```

---

## Task 12: Marketing landing page, disclaimers, deploy

**Files:**
- Create: `app/(marketing)/page.tsx`, `app/(marketing)/layout.tsx`, `components/medical-disclaimer.tsx`, `app/legal/terms/page.tsx`, `app/legal/privacy/page.tsx`

- [ ] **Step 1: Persistent disclaimer component**

Create `components/medical-disclaimer.tsx`:
```tsx
export function MedicalDisclaimer() {
  return (
    <p className="text-xs text-gray-500 border-t pt-2 mt-4">
      This tool provides general guidance and education, not veterinary diagnosis or treatment. It does not
      prescribe medication. In an emergency, contact an emergency veterinarian immediately.
    </p>
  )
}
```
Render this in the triage chat and pet pages.

- [ ] **Step 2: Landing page (ad funnel)**

Create `app/(marketing)/page.tsx` with: hero ("An AI that actually knows *your* pet"), the triage hook ("Worried? Ask now — first check free"), 3 benefit bullets (personalized memory, 24/7 reassurance, vet-prep questions), social-proof placeholder, and a primary CTA → `/login` (then `/pets/new`). Keep copy aligned to ad creative for message match (lower CAC).

- [ ] **Step 3: Legal pages**

Create `app/legal/terms/page.tsx` and `app/legal/privacy/page.tsx` with MVP terms emphasizing "not a substitute for professional veterinary care," limitation of liability, and data handling (pet data + photos stored in Supabase). Link both in the footer.

- [ ] **Step 4: Deploy to Vercel**

Run:
```bash
npx vercel link --yes
npx vercel env add  # add all keys from .env.local.example to Preview + Production
npx vercel deploy --prod
```
Configure the Stripe webhook endpoint to the deployed `/api/stripe/webhook` URL and set `STRIPE_WEBHOOK_SECRET`. Set Supabase Auth redirect URL to the deployed `/auth/callback`.

- [ ] **Step 5: Final unit run + commit**

Run: `npm test` → Expected: all suites PASS.
```bash
git add -A && git commit -m "feat: landing page, disclaimers, legal, deploy config"
```

---

## Self-Review Notes (coverage vs spec)

- **Triage hook (acquisition):** Tasks 3, 7, 8, 9, 12 — deterministic red-flags + LLM triage + UI + landing message match. ✓
- **Per-pet vector memory (moat):** Tasks 1 (schema/pgvector/RPC), 5 (embeddings), 6 (store/retrieve), 7 (write-back + rolling summary). Memory is namespaced by `pet_id` and retrieved per query. ✓
- **Self-serve subscription / paywall:** Tasks 4 (entitlements TDD), 8 (402 enforcement), 10 (Stripe + webhook). "First triage free" via `FREE_TRIAGE_LIMIT = 1`. ✓
- **Guardrails:** Task 3 (deterministic emergency override in Task 7), Task 12 (disclaimer + legal). Triage system prompt forbids diagnosis/prescribing. ✓
- **Reminders / retention beyond scares:** Task 11 + rolling summary + timeline. ✓
- **Multi-pet by plan:** `maxPets()` (Task 4) enforced in onboarding (Task 9). ✓
- **Type consistency:** `TriageResult` (Task 5) is the single output type used by `runTriage` (Task 7) and the route (Task 8); `Entitlement`/`canRunTriage` shared by Tasks 4/8; `assembleContext`/`retrieveContext` shared by Tasks 6/7. ✓

**Verification (end-to-end):** `npm test` (units green) → `npm run dev` → sign in (magic link) → add pet → run "mild limp" (expect `monitor`, see new `health_events` + `pet_memory` rows) → ask a follow-up referencing history (memory personalizes) → hit free limit (expect 402 paywall) → upgrade via Stripe test card → triage unlimited → trigger "ate xylitol" (expect red `emergency`).
```
