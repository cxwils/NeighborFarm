-- Privacy for "Did you visit?" answers (see PRIVACY.md):
--   • store only the DATE of an answer, not the exact time
--   • delete answers older than 12 months (done automatically whenever anyone answers)
--   • forget_device(): lets a phone erase all of its own answers ("Reset my visit data")
-- Paste into Supabase → SQL Editor → Run. Safe to run more than once.

-- 1. Exact timestamp → date only.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'visits' and column_name = 'updated_at') then
    alter table public.visits rename column updated_at to answered_on;
    alter table public.visits alter column answered_on type date using answered_on::date;
  end if;
end $$;
alter table public.visits alter column answered_on set default current_date;

-- 2. Save an answer (one per device per farm) and purge anything older than 12 months.
create or replace function public.record_visit(
  p_farm_id   uuid,
  p_device_id uuid,
  p_response  text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_response not in ('visited', 'not_yet') then
    raise exception 'response must be visited or not_yet';
  end if;
  if not exists (select 1 from farms where id = p_farm_id) then
    raise exception 'farm not found';
  end if;

  insert into visits (farm_id, device_id, response, answered_on)
  values (p_farm_id, p_device_id, p_response, current_date)
  on conflict (farm_id, device_id)
  do update set response = excluded.response, answered_on = current_date;

  delete from visits where answered_on < current_date - interval '12 months';
end;
$$;

-- 3. Erase every answer from one device. Only someone holding that random device ID can do this.
create or replace function public.forget_device(p_device_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  delete from visits where device_id = p_device_id;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.forget_device(uuid) from public;
grant execute on function public.forget_device(uuid) to anon, authenticated;

-- Clear out anything already older than 12 months.
delete from public.visits where answered_on < current_date - interval '12 months';
