-- New users start on the FREE tier (one free triage via FREE_TRIAGE_LIMIT).
-- The 7-day trial is now Stripe-managed (card required at Checkout), not auto-granted at signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, subscription_status)
  values (new.id, new.email, 'none');
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
