-- nearest_legal_raw now returns the same farm details as search_farms (for the farm page).
-- Paste into Supabase → SQL Editor → Run. Safe to run more than once.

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
  source text, source_url text, location_approx boolean,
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
         f.source, f.source_url, f.location_approx,
         f.google_place_id, f.last_checked,
         st_distance(f.location, o.pt) / 1609.344
  from farms f, origin o
  where f.state = (select state from nearest_state)
    and p_product = any (f.products)
  order by f.location <-> o.pt
  limit least(greatest(p_limit, 1), 150);
$$;

grant execute on function public.nearest_legal_raw(double precision, double precision, text, int)               to anon, authenticated;
