-- Common-sense abuse backstops (plan-based caps still enforced in the UI).
create or replace function public.enforce_pet_meds_cap()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if (select count(*) from public.pet_meds where pet_id = new.pet_id and active) >= 30 then
    raise exception 'Reminder limit reached (max 30 per pet).' using errcode = 'check_violation';
  end if;
  return new;
end; $$;

drop trigger if exists pet_meds_cap on public.pet_meds;
create trigger pet_meds_cap before insert on public.pet_meds
  for each row execute function public.enforce_pet_meds_cap();

create or replace function public.enforce_pets_cap()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if (select count(*) from public.pets where user_id = new.user_id) >= 25 then
    raise exception 'Pet limit reached.' using errcode = 'check_violation';
  end if;
  return new;
end; $$;

drop trigger if exists pets_cap on public.pets;
create trigger pets_cap before insert on public.pets
  for each row execute function public.enforce_pets_cap();
