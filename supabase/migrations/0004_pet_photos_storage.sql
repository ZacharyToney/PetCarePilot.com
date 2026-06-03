-- Private bucket for pet photos. Objects are namespaced by owner: {auth.uid()}/{petId}/{uuid}.
-- Idempotent so it can run via MCP and/or Supabase branching without conflicts.
insert into storage.buckets (id, name, public)
values ('pet-photos', 'pet-photos', false)
on conflict (id) do nothing;

drop policy if exists "pet photos read own" on storage.objects;
create policy "pet photos read own" on storage.objects for select to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "pet photos insert own" on storage.objects;
create policy "pet photos insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "pet photos delete own" on storage.objects;
create policy "pet photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
