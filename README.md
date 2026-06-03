# PetCarePilot

**Your pet's care copilot** — an AI pet-health companion that gives instant "is my pet okay?" triage in the
context of a persistent, **per-pet memory** that gets smarter about your specific pet over time.

- **Stack:** Next.js 16 (App Router) · Supabase (Auth / Postgres / pgvector / Storage) · Vercel AI Gateway · Stripe · Resend · pnpm
- **Site:** https://petcarepilot.com

## Development

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests (Vitest)
pnpm typecheck  # tsc --noEmit
```

Copy `.env.example` → `.env.local` and fill in the keys.

## Branches / environments

- `dev` → Development · `staging` → Staging · `main` → Production
- Feature work branches off `dev`; promote `dev` → `staging` → `main`.

The full build plan lives in `docs/superpowers/plans/2026-06-03-pet-health-companion-mvp.md`.

> ⚠️ PetCarePilot provides guidance and education, **not** veterinary diagnosis or treatment. In an
> emergency, contact an emergency veterinarian immediately.
