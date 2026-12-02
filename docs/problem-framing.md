# Problem Framing — NeighborFarm

## Problem Statement

People who want high-quality food such as raw milk, grass-fed beef, and
pasture-raised, corn- and soy-free eggs often have no idea which farms near
them sell it. This is especially true when they're away from home, so they
fall back on processed supermarket food. Meanwhile, small local farms that
produce exactly this food struggle to be discovered and lose sales to large
grocery chains. NeighborFarm helps shoppers quickly find farms within a chosen
radius of their location that carry the specific foods they're looking for.
Shoppers get dependable access to fresh, healthier food wherever they are,
and farms get free exposure to new customers. Unlike existing options, listing
is free and no commission is taken from farms.

---

| Field | Description |
|-------|-------------|
| **WHO** | **Primary: Health-conscious shoppers** who want fresh, minimally processed dairy, meat, eggs and produce, including **travelers** who want to keep eating that way while out of town. **Secondary: Local farms**, especially small ones, that sell directly to consumers and want more visibility and customers without paying for it. |
| **WHAT Problem** | Shoppers don't know where their local farms are or what each one sells, so they default to supermarkets that mostly stock processed food. Farms that sell high-quality products go unnoticed and lose revenue to large chains. **Early signal:** comments on TikTok videos about raw milk show people saying they don't know where to buy it, or that it's unavailable in their state (informal observation; not yet quantified). **Existing alternative:** Localize is a farm marketplace: users find farms, shop 20+ categories, and pay in the app with a stored-value card. NeighborFarm is a **free discovery tool**: **free for farms with no commission**, no money in the app, plus **raw milk legality guidance**. |
| **WHEN** | When a shopper wants a specific high-quality item (e.g. raw milk, grass-fed beef, pasture-raised eggs, vegetables) and doesn't know where to get it nearby. The need is sharpest **when traveling or in an unfamiliar town**, where they'd otherwise have to settle for processed food. |
| **WHAT Job** | "Help me find a farm within *X* miles of where I am, or of a city or ZIP code I choose, that sells the specific food I want, so I can go buy it." |
| **WHAT benefits for the customer** | **Shoppers:** a fast, reliable way to find fresh, high-quality food nearby, at home or on the road, without giving in to processed options. **Farms:** free discovery by new local and visiting customers, which leads to more visits and sales, with no fees or commission. |
| **WHAT benefits for the company** | NeighborFarm is a **non-commercial project** built for a school entrepreneurship competition, so it generates no revenue. Success is measured in two stages. **By the competition (Thursday, 2026-12-03):** **1,000 farms listed**, at least **20 farms in each of the 50 states**. **After launch:** active users (target in the hundreds) and farm visits recorded through the app (see visit tracking below). |

---

## Context & notes for later documents (SRD / PRD)

These are early solution ideas from the kickoff discussion. They are recorded here so they aren't lost, and will be detailed in the SRD/PRD.

### Differentiation from Localize
- Free for farms, with no commission.
- No money in the app: no ordering, cards or checkout. Users find the farm and buy in person.
- Raw milk legality guidance, with a search for the nearest state where it is sold.
- (Filtering by food type is a core feature but not a differentiator, because Localize offers 20+ categories.)

### Search & location
- The default search radius is **20 miles** around the user's current location.
- **Location permission denied:** the user types in a **city or ZIP code** instead. This also lets travelers search a destination before they arrive.

### Empty & filter states
- **No farms found within 20 miles:** show a message and offer to **expand the search to 50 miles**.
- **Filters on:** show a **"Clear filters"** button.

### Farm data sources
| Source | Role |
|--------|------|
| **USDA Local Food Directories API** | Main government list of farms (on-farm markets, CSAs, etc.) |
| **OpenStreetMap Overpass API** | Extra locations to fill gaps, plus opening hours. Volunteers maintain these hours, so they may be out of date. OSM does not provide reviews or photos. |
| **Google Places API** | Live check that a farm still exists and is open, plus current hours, **photos and reviews**. Paid per request after a free monthly credit. Its terms limit storing data, so keep the place ID and fetch details when needed. |
| **PostgreSQL** | NeighborFarm's own database: combined and de-duplicated farm records, organized by state and city |

- **Food filters:** USDA data lists what each farm sells, so the food-type filters are built from it.

> ⚠️ TBD — 待补充: how to match the same farm across the three sources; how often data refreshes.

### Visit tracking
- When a user taps a farm to see its page, the page shows a **"Did you visit?"** button.
- Tapping it opens a menu with two choices: **"I visited"** and **"Not yet"**.
- "I visited" responses count toward the farm-visit success metric.
- Because users have to tap the button themselves, recorded visits will likely be **lower than real visits**. Treat the number as a minimum.

### Raw milk legality
- When the user's ZIP code or state **bans retail raw milk sales**, show a notice saying raw milk sales are banned in their area. Then ask whether they want to **search the nearest state where it's sold**.

- **Legal sources:** a state-by-state raw milk legal tracker built from the **Farm-to-Consumer Legal Defense Fund (FTCLDF) Raw Milk Map** and the **RealMilk State-by-State Legal Map**.
- Rules aren't simply "legal" or "banned"; some states allow on-farm sales only, herd shares, or pet-food labeling. The tracker should record which rule each state has, not just yes or no.
- Show a "laws vary, check local regulations" disclaimer with every raw milk result.

> ⚠️ TBD — 待补充: both sources are maps on websites, not APIs, so the tracker will probably be entered by hand. Decide who updates it and how often, and what to do when the two sources disagree.
