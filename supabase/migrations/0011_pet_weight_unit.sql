-- Remember each pet's preferred weight unit for display. Weight stays stored canonically
-- in weight_kg; weight_unit only controls how it's shown/entered (US users default to lb).
alter table public.pets
  add column if not exists weight_unit text not null default 'kg'
  check (weight_unit in ('kg', 'lb'));
