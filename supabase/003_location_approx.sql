-- Mark farms whose pin is only the town center (no street address listed).
-- Paste into Supabase → SQL Editor → Run. Safe to run more than once.

alter table public.farms add column if not exists location_approx boolean not null default false;

-- Return the flag (plus description & source link) from search_farms.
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
  source text, source_url text, location_approx boolean,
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
         h.source, h.source_url, h.location_approx,
         h.google_place_id, h.last_checked,
         h.distance_miles, count(*) over ()
  from hits h
  order by h.distance_miles
  limit least(greatest(p_limit, 1), 150);
$$;

grant execute on function public.search_farms(double precision, double precision, double precision, text[], int) to anon, authenticated;
