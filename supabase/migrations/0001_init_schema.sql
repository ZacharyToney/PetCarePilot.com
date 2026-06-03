-- PetCarePilot — initial schema, pgvector, RLS, signup trigger
set local search_path = public, extensions;

create extension if not exists vector with schema extensions;

-- Enums
create type plan_tier as enum ('free','pro','family');
create type sub_status as enum ('trialing','active','past_due','canceled','none');
create type event_type as enum ('triage','weight','note','vaccine','med','vet_visit');
create type severity as enum ('emergency','vet_soon','monitor','info');

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  stripe_customer_id text,
  plan plan_tier not null default 'free',
  subscription_status sub_status not null default 'none',
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text not null default 'dog',
  breed text,
  sex text,
  neutered boolean,
  birthdate date,
  weight_kg numeric,
  known_conditions text[] not null default '{}',
  photo_url text,
  created_at timestamptz not null default now()
);
create index pets_user_id_idx on public.pets(user_id);

create table public.pet_meds (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  name text not null,
  dose text,
  schedule text,
  next_due_at timestamptz,
  active boolean not null default true
);
create index pet_meds_pet_id_idx on public.pet_meds(pet_id);

create table public.health_events (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  type event_type not null,
  summary text not null,
  severity severity,
  payload jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index health_events_pet_id_idx on public.health_events(pet_id, occurred_at desc);

create table public.pet_memory (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  content text not null,
  embedding extensions.vector(1536),
  source_event_id uuid references public.health_events(id) on delete set null,
  created_at timestamptz not null default now()
);
create index pet_memory_pet_id_idx on public.pet_memory(pet_id);
create index pet_memory_embedding_idx on public.pet_memory
  using hnsw (embedding extensions.vector_cosine_ops);

create table public.pet_summaries (
  pet_id uuid primary key references public.pets(id) on delete cascade,
  summary text not null default '',
  updated_at timestamptz not null default now()
);

create table public.triage_messages (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  image_url text,
  created_at timestamptz not null default now()
);
create index triage_messages_pet_id_idx on public.triage_messages(pet_id, created_at);

create table public.usage_counters (
  user_id uuid primary key references auth.users(id) on delete cascade,
  triage_count int not null default 0,
  period_start date not null default current_date
);

-- Row Level Security (owners only)
alter table public.profiles enable row level security;
alter table public.pets enable row level security;
alter table public.pet_meds enable row level security;
alter table public.health_events enable row level security;
alter table public.pet_memory enable row level security;
alter table public.pet_summaries enable row level security;
alter table public.triage_messages enable row level security;
alter table public.usage_counters enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own pets" on public.pets
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own pet_meds" on public.pet_meds for all to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())));

create policy "own health_events" on public.health_events for all to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())));

create policy "own pet_memory" on public.pet_memory for all to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())));

create policy "own pet_summaries" on public.pet_summaries for all to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())));

create policy "own triage_messages" on public.triage_messages for all to authenticated
  using (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.user_id = (select auth.uid())));

create policy "own usage" on public.usage_counters
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Auto-create a profile (with a 7-day trial) on signup
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, subscription_status, trial_ends_at)
  values (new.id, new.email, 'trialing', now() + interval '7 days');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
