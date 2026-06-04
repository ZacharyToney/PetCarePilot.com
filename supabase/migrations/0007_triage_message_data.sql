-- Persist the full structured triage result per assistant message so history shows
-- complete guidance (not just the headline).
alter table public.triage_messages add column if not exists data jsonb;
