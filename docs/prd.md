# PRD — NeighborFarm

> Version: V0.1
> Date: 2026-12-01
> Author: NeighborFarm team
> Related: [Problem Framing](problem-framing.md) · [SRD](srd.md)

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| V0.1 | 2026-12-01 | NeighborFarm team | First draft: Phase 1 competition demo |
| V0.2 | 2026-12-01 | NeighborFarm team | Added "Milk" filter; multiple filters require all foods; max radius 250 mi; result limit 150; restricted-state banner confirmed |
| V0.3 | 2026-12-01 | NeighborFarm team | Raw milk farms also appear under the Milk filter |
| V0.4 | 2026-12-01 | NeighborFarm team | Hand-entered GetRawMilk farms; approximate-location farms show "Call farm" instead of directions |
| V0.5 | 2026-12-02 | NeighborFarm team | Farm types (CSA / on-farm market / farm shop / raw milk farm) with colored pins and badges; food emoji; mini map on farm pages; brand header and app icon; raw milk law table for 50 states ("pet food only" treated as banned for people) |
| V0.6 | 2026-12-02 | NeighborFarm team | Privacy: location rounded to ~1 km on device and never stored; explanation shown before the location prompt; visit answers keep only the date, are purged after 12 months and can be erased in-app; Privacy screen and PRIVACY.md |

## 2. Background

Shoppers who want high-quality food such as raw milk, grass-fed beef and pasture-raised eggs often don't know which farms nearby sell it, especially when traveling. Small farms that sell this food struggle to be found. Localize already exists, but it's a marketplace with in-app ordering and a stored-value card. NeighborFarm is a **free discovery tool**: no fees or commission for farms, no money in the app, and **raw milk legality guidance**.

This PRD specifies the **Phase 1 competition demo** due **Thursday, 2026-12-03**. The demo must work live through Expo Go on a phone mirrored to a projector. Phase 2 features are listed in the SRD §5.4.

## 3. Overview

| Item | Details |
|---|---|
| Related docs | Problem Framing, SRD V0.1 |
| Designs | No Figma. Screens are described in words with ASCII sketches in §4.1 |
| Platform | iOS + Android mobile app (React Native + Expo, TypeScript); demoed in **Expo Go** |
| Language | English only |
| Screens | S1 Search (map) · S2 Results list · S3 Filters · S4 Farm page · S5 Location fallback (city/ZIP) · overlays: empty results, raw milk notice, visit menu |
| Core function | Find farms within a radius that sell a specific food, see them on a map or list, view the farm, get directions, and record a visit |

## 4. Product Requirements

### 4.0 User Flow

```
App opens
   │
   ├─ Location allowed ──► S1 Map: farms within 20 mi of current location
   └─ Location denied ───► S5 Enter city / ZIP ──► S1 Map around that place
                                    │
S1 Map ⇄ S2 List (toggle; same results)
   │
   ├─ Tap "Filters" ──► S3 choose foods ──► back to S1/S2, results filtered
   │                         │
   │                         └─ Raw Milk / Raw Dairy selected AND sales banned in user's state
   │                               ──► Raw milk notice ──► "Search [nearest legal state]"
   │
   ├─ 0 results ──► Empty state: +5 / +10 / +50 / +75 / +100 mi
   │
   └─ Tap farm ──► S4 Farm page ──► "Get directions" (opens Maps app)
                              └──► "Did you visit?" ──► menu: I visited / Not yet
```

| Step | Screen | User action | Key metric | Branch |
|---|---|---|---|---|
| 1. Launch | S1 / S5 | Grants or denies location | % granting location | Denied → S5 |
| 2. Search | S1 | Sees nearby farms (20 mi) | Searches with ≥1 result | 0 results → empty state |
| 3. Filter | S3 | Chooses food types | Most-used filters | Raw milk + banned state → notice |
| 4. Browse | S1 / S2 | Moves the map, scrolls the list, toggles views | — | — |
| 5. Farm | S4 | Views details, gets directions | Taps on "Get directions" | — |
| 6. Visit | S4 | Taps "Did you visit?" → I visited / Not yet | "I visited" count | — |

**Data passed between screens:**
- S5 → S1: `{ lat, lng, label, stateCode }` sets the search center and the state used for raw milk rules.
- S3 → S1/S2: `selectedProducts: Product[]` refilters the search.
- S1/S2 → S4: `farmId` plus `distanceMiles`, so the farm page loads without recalculating distance.
- Raw milk notice → S1/S2: `{ stateCode, product }` switches to the nearest-legal-state search mode.

### 4.1 Frontend Requirements (iOS / Android app)

#### S1 — Search (Map), home screen

```
┌─────────────────────────────┐
│ 📍 Near: Current location ▾ │  ← tap to change (opens S5)
│ [ Filters (2) ] [Clear] [≡] │  ← filters, clear (only when active), list toggle
│ Radius: 20 mi ▾             │
├─────────────────────────────┤
│        🌾      🌾           │
│   🌾      (●) you           │
│              🌾        🌾   │
│                             │
├─────────────────────────────┤
│ 14 farms within 20 mi       │  ← summary bar; tap → list
└─────────────────────────────┘
```

- On launch, ask for location permission (while using the app only). If granted, center on the user and load farms within **20 mi**.
- The map shows the user's position plus one pin per farm. Tapping a pin shows a callout (name, distance, top 3 foods); tapping the callout opens S4.
- The **radius selector** defaults to 20 mi. Users can choose a different value at any time (see the empty state for increase steps).
- The **"Near:" label** shows "Current location" or the city/ZIP the user entered. Tapping it opens S5.
- **"Clear"** appears only when at least one filter is active.
- The summary bar shows "N farms within X mi" and opens S2 when tapped.
- **Loading state:** spinner over the map plus "Finding farms near you…"
- **Error state:** "Couldn't load farms. Check your connection." with a **Retry** button.

**Acceptance criteria:**
- [ ] With location allowed, the map centers on the user and shows farms within 20 mi within 3 s on a normal connection.
- [ ] With 0 filters active, the "Clear" button is hidden; with 1 or more, it's visible and resets all filters in one tap.
- [ ] Tapping a pin's callout opens that farm's S4 page.
- [ ] Turning off network and searching shows the error state with a working Retry.

#### S2 — Results List

```
┌─────────────────────────────┐
│ 📍 Near: Deland, FL ▾       │
│ [ Filters (1) ] [Clear] [🗺] │
├─────────────────────────────┤
│ Sunny Acres Dairy    3.2 mi │
│ Raw Milk · Eggs · Beef      │
│ ─────────────────────────── │
│ Oak Hill Farm        7.9 mi │
│ Vegetables · Fruit · Honey  │
│ ─────────────────────────── │
│ ...                         │
└─────────────────────────────┘
```

- Same results as S1, **sorted by distance**, nearest first.
- Each row: farm name, distance (1 decimal, miles), up to 3 food tags (filtered foods first), and the city if the search is not around current location.
- Tapping a row opens S4. The map toggle returns to S1 with the same results and filters.

**Acceptance criteria:**
- [ ] The list count equals the map pin count for the same search.
- [ ] Rows are in ascending distance order.
- [ ] Switching map → list → map keeps filters and radius unchanged.

#### S3 — Filters

```
┌─────────────────────────────┐
│ Filter by food        Done  │
├─────────────────────────────┤
│ [Raw Milk] [Raw Dairy]      │
│ [Milk] [Eggs] [Beef]        │
│ [Pork]                      │
│ [Poultry] [Vegetables]      │
│ [Fruit] [Honey]             │
│                             │
│ Clear filters               │
└─────────────────────────────┘
```

- Bottom sheet with toggle chips: **Raw Milk, Raw Dairy, Milk, Eggs, Beef, Pork, Poultry, Vegetables, Fruit, Honey**.
- Selecting several shows only farms that sell **all** of them (AND logic). Because this narrows results quickly, the empty state's "Clear filters" button matters here.
- "Done" applies the filters; the filter button shows the count, e.g. "Filters (2)".
- Raw milk and raw dairy chips show a small ⓘ. Tapping it shows: "Raw milk laws vary by state — check local regulations."

**Acceptance criteria:**
- [ ] Choosing Eggs + Honey shows only farms tagged **both** Eggs and Honey. A farm with only Eggs is not shown.
- [ ] A farm whose data says only "milk" (not "raw milk") appears under the **Milk** filter and does **not** appear under the Raw Milk filter.
- [ ] A farm tagged **Raw Milk** also appears under the **Milk** filter.
- [ ] "Clear filters" deselects every chip and shows all farms in the radius again.

#### Empty State — No farms in radius

```
┌─────────────────────────────┐
│   No farms within 20 mi     │
│   with your filters.        │
│                             │
│   Search farther:           │
│ [+5] [+10] [+50] [+75] [+100]│
│                             │
│   [Clear filters]           │  ← only if filters active
└─────────────────────────────┘
```

- Appears over S1 / in S2 when the search returns 0 farms.
- Each button **adds** that many miles to the current radius (e.g. 20 + 50 = 70 mi) and re-runs the search. It can be used again if there are still no results.
- The heading always shows the current radius.
- **Maximum radius: 250 mi.** If a button would go past 250, the radius is set to 250. At 250 mi the increase buttons are hidden, and the message reads "No farms within 250 mi with your filters. Try removing a filter or searching another city/ZIP."

**Acceptance criteria:**
- [ ] At 20 mi with 0 results, tapping **+50** searches at **70 mi** and the radius selector shows 70 mi.
- [ ] "Clear filters" appears in the empty state only when filters are active.
- [ ] At 200 mi, tapping **+100** searches at **250 mi** (not 300), and the increase buttons are then hidden.

#### S4 — Farm Page

```
┌─────────────────────────────┐
│ ←  Sunny Acres Dairy        │
│ [ photo  photo  photo  → ]  │  ← Google Places photos
│ ★ 4.7 (38 reviews) · Open   │
│ 3.2 mi · 120 Farm Rd, ...   │
│ Raw Milk · Eggs · Beef · Milk│
│ Hours: Mon–Sat 8am–5pm ▾    │
│                             │
│ [  Get directions  ]        │
│ [  Did you visit?  ]        │
│                             │
│ Reviews                     │
│ "Best eggs around..." — ★5  │
│ ...                         │
│ Data: USDA · checked Dec 1  │
└─────────────────────────────┘
```

- **From the NeighborFarm database:** name, address, distance, food tags, phone/website (if available), data source and date last checked.
- **Loaded live from Google Places** (only if a Google place ID is linked): photos (up to 5), rating, review count, up to 3 reviews, open/closed now, and hours. If Google fails or there's no place ID, hide photos and reviews and show OSM/USDA hours if available.
- Food tags include **"Milk"** for farms whose milk isn't labeled raw. Raw milk farms show **"Raw Milk"** only; their hidden Milk tag is used for filtering, so the same product isn't listed twice.
- If a raw milk or raw dairy tag is shown, add the line: "Raw milk laws vary by state — check local regulations."
- **"Get directions"** opens the phone's default maps app with the farm's address.
- **Approximate-location farms** (`location_approx = true`; no street address listed, pin = town center): show "📍 Approximate area — contact the farm for the pickup address" under the address, replace "Get directions" with **"View listing"** (opens the farm website, or the GetRawMilk listing if there is no website). Phone numbers are not stored for hand-entered farms because the repo is public, and draw the map pin as a hollow/faded marker.
- **Hand-entered raw milk farms** show the credit line "Raw milk listing: GetRawMilk.com".
- **"Did you visit?"** opens a menu:

```
┌─────────────────────────────┐
│ Did you visit Sunny Acres?  │
│  [ I visited ]  [ Not yet ] │
└─────────────────────────────┘
```

- **I visited:** saves the visit, then the button changes to "✓ Visited". **Not yet:** saves a "not yet" response and closes the menu.
- One response per device per farm. Choosing again updates the earlier response.

**Acceptance criteria:**
- [ ] A farm with a place ID shows Google photos and rating. A farm without one still shows name, address, distance and food tags, with no empty photo frame.
- [ ] "Get directions" opens Apple Maps (iOS) / Google Maps (Android) set to the farm's address.
- [ ] Tapping "I visited" creates one `visits` row. Tapping it again on the same phone doesn't create a second row.
- [ ] After "I visited", the button reads "✓ Visited", even after leaving and reopening the page.

#### S5 — Location Fallback (City / ZIP)

```
┌─────────────────────────────┐
│ Where should we look?       │
│ [ City or ZIP code      🔍] │
│                             │
│ [ Use my current location ] │  ← only if permission can be asked again
└─────────────────────────────┘
```

- Shown when location permission is denied, or when the user taps "Near:" on S1/S2.
- Accepts a 5-digit ZIP or "City, ST". Converts it to coordinates and a state code.
- Invalid or unknown input: "We couldn't find that place. Try a ZIP code or 'City, ST'."

**Acceptance criteria:**
- [ ] Entering `32720` centers the search on that ZIP and sets the state to FL.
- [ ] Entering a nonsense string shows the error message without crashing.

#### Raw Milk Notice — State Ban

```
┌─────────────────────────────┐
│ ⚠ Raw milk sales are banned │
│   in [State].               │
│                             │
│ The nearest state where it's│
│ sold is [Nearest State].    │
│                             │
│ [ Search [Nearest State] ]  │
│ [ Not now ]                 │
│ Laws vary — check local     │
│ regulations. Sources: FTCLDF,│
│ RealMilk.                   │
└─────────────────────────────┘
```

- **Trigger:** the user turns on the **Raw Milk** or **Raw Dairy** filter, and the search state's rule for that product is **banned**.
- "Search [Nearest State]" switches to the nearest-legal-state search (§4.2). The header shows "Raw milk farms in [State] · X mi away".
- "Not now" closes the notice and keeps the normal search. Results may be empty.
- If the rule is **restricted** (e.g. on-farm sales only or herd shares), show a softer info banner instead: "In [State], raw milk is available only through [rule]."

**Acceptance criteria:**
- [ ] With the search set in a state marked banned and the Raw Milk filter on, the notice appears and names the nearest legal state.
- [ ] Tapping "Search [State]" shows raw milk farms in that state sorted by distance from the user.
- [ ] In a state marked legal for retail sales, no notice appears.

#### Platform differences (iOS vs Android)

| Area | iOS | Android |
|---|---|---|
| Map | Apple Maps (react-native-maps default) | Google Maps |
| Directions | Opens Apple Maps | Opens Google Maps |
| Location prompt | System dialog; denial is final until Settings | Can be asked again unless "Don't ask again" |

### 4.2 Data & Business Logic

**Search**
- Center: device location, or the coordinates of the entered city/ZIP.
- Radius: default **20 mi**; empty-state buttons add +5/+10/+50/+75/+100 to the current radius, up to a **maximum of 250 mi**.
- Results: farms whose location is within the radius (PostGIS distance) that carry **every** selected product, **sorted by distance ascending**.
- Result limit: **150 farms** per search (the nearest 150). If more exist, the summary bar reads "Showing nearest 150 farms".

**Food tags (product normalization)**
Source product text from USDA/OSM is mapped to NeighborFarm tags:

| Tag | Assigned when source data says… |
|---|---|
| Raw Milk | explicitly "raw milk" |
| Raw Dairy | "raw" + cheese / butter / cream / kefir / yogurt / dairy |
| Milk | any milk, **raw or not**. Farms tagged Raw Milk are always also tagged Milk. Plain "dairy" without "raw" also counts as Milk. |
| Eggs | eggs |
| Beef | beef, cattle |
| Pork | pork, hogs |
| Poultry | poultry, chicken, turkey, duck |
| Vegetables | vegetables, produce |
| Fruit | fruit, berries, orchard |
| Honey | honey |

> ⚠️ TBD — 待补充: final mapping table, built from the actual USDA product field values.

**Raw milk legality**
- `raw_milk_laws` table: one row per state, with a rule for **raw milk** and one for **raw dairy**. Each rule is `retail_legal`, `restricted` (on-farm only, herd share, pet food) or `banned`.
- Built by hand from the **FTCLDF Raw Milk Map** and the **RealMilk state-by-state map**. If the sources disagree, store the **stricter** rule and add a note.
- The user's state comes from the device's reverse-geocoded location, or from the city/ZIP entered on S5.

**Nearest legal state**
- Find raw milk farms (or raw dairy farms, matching the active filter) in states where that product is not `banned`, nearest to the user first.
- The state of the nearest result is the "nearest legal state". The search then shows farms in that state sorted by distance from the user.
- No separate state-border data is needed.

**Visits**
- Each install generates a random anonymous **device ID** stored on the phone.
- `visits` stores one row per (farm, device) with `visited` or `not_yet`. A new response replaces the previous one.
- Metric: count of `visited` rows (overall and per farm). Treat it as a minimum, since visits are self-reported.

**Data refresh**
- Phase 1: one-time import before the demo. Refresh frequency in Phase 2: ⚠️ TBD — 待补充.

### 4.3 Admin

There's no custom admin panel in Phase 1. The **Supabase dashboard's table editor** is used to:
- update `raw_milk_laws` (rule, source notes, date last checked);
- fix individual farm records (name, products, location) found during testing;
- view `visits` counts.

### 4.4 Backend & API

**Business summary (PM):**
- **Farm search:** returns farms within a radius of a point, filtered by products, sorted by distance.
- **Nearest legal raw milk/dairy:** returns the nearest state where the product is not banned, plus its farms.
- **Farm details:** Google Places details (photos, rating, reviews, hours, open now) fetched through the backend so the API key isn't in the app.
- **Record visit:** saves "I visited" / "Not yet" per device and farm.
- **Data import (one-time):** USDA Local Food Directories → OSM Overpass (fill gaps) → combine duplicates → link Google place IDs → load into Supabase.
- **Performance:** search returns in under 1 s for 150 results.

**Technical details (dev):**
> ⚠️ The developer should review and adjust the following.

*Tables (Supabase / PostgreSQL + PostGIS):*

```sql
create extension if not exists postgis;

create table farms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  city text,
  state char(2) not null,
  zip text,
  location geography(Point, 4326) not null,
  products text[] not null default '{}',   -- normalized tags, e.g. {'raw_milk','milk','eggs'}; raw_milk always implies milk
  phone text,
  website text,
  hours_text text,                          -- from USDA/OSM; Google hours fetched live
  source text not null check (source in ('usda','osm')),
  source_id text,
  google_place_id text,                     -- only this is stored from Google
  last_checked date,
  unique (source, source_id)
);
create index farms_location_idx on farms using gist (location);
create index farms_products_idx on farms using gin (products);
create index farms_state_idx on farms (state);

create table raw_milk_laws (
  state char(2) primary key,
  raw_milk_rule text not null check (raw_milk_rule in ('retail_legal','restricted','banned')),
  raw_dairy_rule text not null check (raw_dairy_rule in ('retail_legal','restricted','banned')),
  rule_detail text,           -- e.g. 'on-farm sales only', 'herd share'
  ftcldf_note text,
  realmilk_note text,
  last_checked date not null
);

create table visits (
  farm_id uuid references farms(id) on delete cascade,
  device_id uuid not null,
  response text not null check (response in ('visited','not_yet')),
  updated_at timestamptz not null default now(),
  primary key (farm_id, device_id)
);
```

*Database functions (called with `supabase.rpc`):*
- `search_farms(lat, lng, radius_miles, products text[] default null, limit_n int default 150)`: clamp `radius_miles` to 250; `ST_DWithin(location, point, radius_miles * 1609.34)`; `products @> $products` (contains **all** selected) when filters are set; `order by ST_Distance`; `limit limit_n`. Returns farm fields, `distance_miles` and `total_count` (for the "Showing nearest 150" message).
- `nearest_legal_raw(lat, lng, product text)`: joins `farms` to `raw_milk_laws` where the product's rule ≠ `banned` and `product = any(products)`, ordered by distance. Returns the nearest state and its farms.
- `record_visit(farm_id, device_id, response)`: upsert into `visits`.

*Row-level security:* `farms` and `raw_milk_laws` are read-only for anonymous users. `visits` allows no direct reads or writes from the app, only through `record_visit` (`security definer`).

*Supabase Edge Function `place-details`:* takes a `place_id` and calls **Google Places API (New)** Place Details with a field mask limited to photos, rating, userRatingCount, reviews, currentOpeningHours and businessStatus. It returns photo URLs through the Places photo endpoint. The Google key is stored as a Supabase secret.

*Import script (Node + TypeScript, run locally):*
1. Pull USDA Local Food Directories records by state (API key required).
2. Pull OSM farm shops (e.g. `shop=farm`) through Overpass for states with fewer than 20 farms.
3. Normalize products using the §4.2 table.
4. Treat records with similar names within ~100 m as duplicates and keep the USDA one.
5. Use Google Places Text Search to find a `place_id` for each farm. Skip farms marked permanently closed.
6. Upsert into `farms`. Print a count per state and confirm **≥ 20 farms in each of the 50 states and ≥ 1,000 in total**.

*App libraries:* `@supabase/supabase-js`, `react-native-maps`, `expo-location` (permission, location, geocoding, reverse geocoding), `@react-native-async-storage/async-storage` (device ID), `expo-crypto` (UUID). All work in **Expo Go**.

## 5. Data Requirements

### 5.1 Event Tracking

There's no analytics SDK in Phase 1. The only tracked data is the `visits` table (I visited / Not yet).
⚠️ TBD — 待补充 for Phase 2: search, filter use, empty results, "Get directions" taps, and location permission granted or denied.

### 5.2 A/B Testing

Not planned (no live users before the competition).

## 6. Non-functional Requirements

### 6.1 Performance
- First farms appear on the map within **3 s** of launch on a normal connection.
- `search_farms` responds in under 1 s for ≤ 150 results.
- Google Places details load **after** the farm page opens. The page shows its own data immediately.

### 6.2 Fallbacks & Error Handling
| Failure | Behavior |
|---|---|
| Location denied | Show S5 (city/ZIP) |
| Supabase unreachable | Error state with Retry |
| Google Places fails or no place ID | Hide photos and reviews; show USDA/OSM hours if available |
| Geocoding fails | Error message on S5 |
| Live demo fails | Play the backup screen recording (see §7) |

### 6.3 Accessibility
- All buttons and chips have screen-reader labels (`accessibilityLabel`), e.g. "Raw Milk filter, selected".
- Touch targets ≥ 44×44 pt. Text respects the phone's font size settings.
- Color isn't the only indicator: selected chips also show a checkmark.
- Text contrast meets WCAG AA.

### 6.4 SEO
Not applicable (native mobile app).

### 6.5 Security
- **The Google Places key is never shipped in the app.** Calls go through the `place-details` Edge Function.
- The app contains only the Supabase **anon** key. Row-level security as in §4.4.
- City/ZIP input is trimmed and length-limited before geocoding.
- `record_visit` validates that `farm_id` exists and that `response` is one of the two allowed values.

## 7. Launch Strategy

| Item | Details |
|---|---|
| Release | Competition demo only, run through **Expo Go** on one phone mirrored to the projector. No App Store / Google Play release. |
| Dependencies | USDA API key, Google Cloud project with Places API (New) and usage caps, Supabase project with PostGIS, `raw_milk_laws` filled for all 50 states, import completed (≥ 1,000 farms, ≥ 20 per state) |
| Fallback plan | Record a **backup screen video** of the full flow on Wednesday. Bring a phone hotspot. Test the demo search location in advance, choosing one with lots of farms. |
| Date | **Thursday, 2026-12-03** |

**Suggested build order (Tue → Thu):**
1. **Tue:** Supabase tables + `search_farms`; import script; confirm farm counts per state.
2. **Wed AM:** S1 map + S2 list + S5 city/ZIP + radius and empty state.
3. **Wed PM:** S3 filters + S4 farm page + `place-details` + "Did you visit?" menu.
4. **Wed night:** `raw_milk_laws` data + raw milk notice; full test run; record the backup video.
5. **Thu:** Demo.
