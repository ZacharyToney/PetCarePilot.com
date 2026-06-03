-- Per-pet vector search. security invoker so RLS on pet_memory enforces ownership.
create or replace function public.match_pet_memories(
  p_pet_id uuid,
  query_embedding extensions.vector(1536),
  match_count int default 6
)
returns table (id uuid, content text, similarity float)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select m.id, m.content, 1 - (m.embedding <=> query_embedding) as similarity
  from public.pet_memory m
  where m.pet_id = p_pet_id and m.embedding is not null
  order by m.embedding <=> query_embedding
  limit match_count;
$$;
