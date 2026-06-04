-- Persist the storage object paths for photos attached to a triage message so the
-- chat can re-sign fresh URLs and reload images later (signed URLs expire). Supports
-- multiple photos per message. The legacy single `image_url` column is left in place.
alter table public.triage_messages add column if not exists image_paths text[];
