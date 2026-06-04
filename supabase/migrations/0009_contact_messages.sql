-- Contact form submissions. Written only by the server (service-role) from
-- /api/contact. RLS is enabled with NO policies, so anon/authenticated clients
-- cannot read or write — only the service-role key (which bypasses RLS) can.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  message text not null,
  user_id uuid references auth.users (id) on delete set null,
  meta jsonb
);

create index if not exists contact_messages_created_at_idx
  on public.contact_messages (created_at desc);

-- Used by the per-email rate-limit check in the API route.
create index if not exists contact_messages_email_created_idx
  on public.contact_messages (email, created_at desc);

alter table public.contact_messages enable row level security;
-- Intentionally no policies: locked to the service-role client.
