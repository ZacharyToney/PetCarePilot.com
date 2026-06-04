-- Flags so lifecycle emails (welcome, trial-ending) are sent at most once per user.
alter table public.profiles
  add column if not exists welcomed boolean not null default false,
  add column if not exists trial_reminded boolean not null default false;
