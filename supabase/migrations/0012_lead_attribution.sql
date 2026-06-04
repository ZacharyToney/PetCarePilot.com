-- First-touch ad attribution, captured at email-submit (the same-browser moment the ad
-- click identifiers still exist), keyed by email so server-side conversions (CAPI + GA4
-- Measurement Protocol) can attach them AFTER the magic-link browser hop. The browser that
-- opens the magic link has none of these cookies, so we persist them here and match on email.
-- Service-role only: RLS enabled with NO policies (the API + webhook use the service role).
create table if not exists public.lead_attribution (
  email text primary key,
  fbc text,
  fbp text,
  fbclid text,
  ga_client_id text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  landing_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lead_attribution enable row level security;
