-- Allow hand-entered farms (e.g. from GetRawMilk.com) and store the listing they came from.
-- Paste into Supabase → SQL Editor → Run. Safe to run more than once.

alter table public.farms drop constraint if exists farms_source_check;
alter table public.farms add constraint farms_source_check
  check (source in ('usda', 'osm', 'getrawmilk', 'manual'));

alter table public.farms add column if not exists source_url text;
