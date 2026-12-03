-- NeighborFarm database setup (PRD §4.4)
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.

create extension if not exists postgis with schema extensions;

-- ─── Tables ────────────────────────────────────────────────────────────────

create table if not exists public.farms (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  address         text,
  city            text,
  state           char(2) not null,
  zip             text,
  location        extensions.geography(Point, 4326) not null,
  products        text[] not null default '{}',  -- e.g. {raw_milk,milk,eggs}; raw_milk always implies milk
  description     text,
  phone           text,
  website         text,
  hours_text      text,                           -- from USDA/OSM; Google hours are fetched live
  source          text not null check (source in ('usda', 'osm', 'getrawmilk', 'manual')),
  source_url      text,                           -- listing page used, for credit
  source_id       text,
  google_place_id text,                           -- the only thing stored from Google
  last_checked    date,
  location_approx boolean not null default false, -- true = no street address; pin is the town center
  farm_type       text,                           -- csa | on_farm_market | farm_shop | raw_milk_farm
  unique (source, source_id)
);
alter table public.farms add column if not exists source_url text;
alter table public.farms add column if not exists location_approx boolean not null default false;
alter table public.farms add column if not exists farm_type text;

create index if not exists farms_location_idx on public.farms using gist (location);
create index if not exists farms_products_idx on public.farms using gin (products);
create index if not exists farms_state_idx    on public.farms (state);

create table if not exists public.raw_milk_laws (
  state          char(2) primary key,
  raw_milk_rule  text not null check (raw_milk_rule  in ('retail_legal', 'restricted', 'banned')),
  raw_dairy_rule text not null check (raw_dairy_rule in ('retail_legal', 'restricted', 'banned')),
  rule_detail    text,   -- e.g. 'on-farm sales only', 'herd share'
  ftcldf_note    text,
  realmilk_note  text,
  last_checked   date not null
);

create table if not exists public.visits (
  farm_id    uuid not null references public.farms(id) on delete cascade,
  device_id  uuid not null,
  response   text not null check (response in ('visited', 'not_yet')),
  answered_on date not null default current_date,   -- date only (privacy); purged after 12 months
  primary key (farm_id, device_id)
);

-- ─── Security: read-only farms & laws; visits only via record_visit() ─────

alter table public.farms         enable row level security;
alter table public.raw_milk_laws enable row level security;
alter table public.visits        enable row level security;

drop policy if exists "farms are public"         on public.farms;
drop policy if exists "raw milk laws are public" on public.raw_milk_laws;
create policy "farms are public"         on public.farms         for select to anon, authenticated using (true);
create policy "raw milk laws are public" on public.raw_milk_laws for select to anon, authenticated using (true);
-- No policies on visits: the app cannot read or write it directly.

revoke all on public.farms, public.raw_milk_laws, public.visits from anon, authenticated;
grant select on public.farms, public.raw_milk_laws to anon, authenticated;

-- ─── Functions (called from the app with supabase.rpc) ────────────────────

-- Farms within a radius that sell ALL selected products, nearest first.
drop function if exists public.search_farms(double precision, double precision, double precision, text[], int);
create function public.search_farms(
  p_lat          double precision,
  p_lng          double precision,
  p_radius_miles double precision default 20,
  p_products     text[]           default null,
  p_limit        int              default 150
)
returns table (
  id uuid, name text, address text, city text, state char(2), zip text,
  lat double precision, lng double precision, products text[],
  description text, phone text, website text, hours_text text,
  source text, source_url text, location_approx boolean, farm_type text,
  google_place_id text, last_checked date,
  distance_miles double precision, total_count bigint
)
language sql stable
set search_path = public, extensions
as $$
  with origin as (
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as pt
  ),
  hits as (
    select f.*, st_distance(f.location, o.pt) / 1609.344 as distance_miles
    from farms f, origin o
    where st_dwithin(f.location, o.pt, least(greatest(p_radius_miles, 1), 250) * 1609.344)
      and (p_products is null or cardinality(p_products) = 0 or f.products @> p_products)
  )
  select h.id, h.name, h.address, h.city, h.state, h.zip,
         st_y(h.location::geometry), st_x(h.location::geometry), h.products,
         h.description, h.phone, h.website, h.hours_text,
         h.source, h.source_url, h.location_approx, h.farm_type,
         h.google_place_id, h.last_checked,
         h.distance_miles, count(*) over ()
  from hits h
  order by h.distance_miles
  limit least(greatest(p_limit, 1), 150);
$$;

-- Nearest state where raw milk / raw dairy is not banned, and its farms (nearest first).
drop function if exists public.nearest_legal_raw(double precision, double precision, text, int);
create function public.nearest_legal_raw(
  p_lat     double precision,
  p_lng     double precision,
  p_product text,               -- 'raw_milk' or 'raw_dairy'
  p_limit   int default 150
)
returns table (
  id uuid, name text, address text, city text, state char(2), zip text,
  lat double precision, lng double precision, products text[],
  description text, phone text, website text, hours_text text,
  source text, source_url text, location_approx boolean, farm_type text,
  google_place_id text, last_checked date,
  distance_miles double precision
)
language sql stable
set search_path = public, extensions
as $$
  with origin as (
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as pt
  ),
  nearest_state as (
    select f.state
    from farms f
    join raw_milk_laws l on l.state = f.state, origin o
    where p_product in ('raw_milk', 'raw_dairy')
      and p_product = any (f.products)
      and (case when p_product = 'raw_milk' then l.raw_milk_rule else l.raw_dairy_rule end) <> 'banned'
    order by f.location <-> o.pt
    limit 1
  )
  select f.id, f.name, f.address, f.city, f.state, f.zip,
         st_y(f.location::geometry), st_x(f.location::geometry), f.products,
         f.description, f.phone, f.website, f.hours_text,
         f.source, f.source_url, f.location_approx, f.farm_type,
         f.google_place_id, f.last_checked,
         st_distance(f.location, o.pt) / 1609.344
  from farms f, origin o
  where f.state = (select state from nearest_state)
    and p_product = any (f.products)
  order by f.location <-> o.pt
  limit least(greatest(p_limit, 1), 150);
$$;

-- Save "I visited" / "Not yet" (one answer per device per farm; a new answer replaces the old).
-- Only the date is kept, and answers older than 12 months are purged (see PRIVACY.md).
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

-- Erase every answer from one device ("Reset my visit data" in the app).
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

-- Has this device already answered for this farm? (so the button can show "✓ Visited")
create or replace function public.get_visit(p_farm_id uuid, p_device_id uuid)
returns text
language sql stable
security definer
set search_path = public
as $$
  select response from visits where farm_id = p_farm_id and device_id = p_device_id;
$$;

revoke all on function public.record_visit(uuid, uuid, text) from public;
revoke all on function public.get_visit(uuid, uuid)          from public;
revoke all on function public.forget_device(uuid)             from public;
grant execute on function public.search_farms(double precision, double precision, double precision, text[], int) to anon, authenticated;
grant execute on function public.nearest_legal_raw(double precision, double precision, text, int)               to anon, authenticated;
grant execute on function public.record_visit(uuid, uuid, text) to anon, authenticated;
grant execute on function public.get_visit(uuid, uuid)          to anon, authenticated;
grant execute on function public.forget_device(uuid)             to anon, authenticated;
