# SRD — NeighborFarm

> Version: V0.1
> Date: 2026-12-01
> Author: NeighborFarm team
> Builds on: [Problem Framing](problem-framing.md)

---

## 1. Customer

**Primary: Health-conscious shoppers (external)**
- Everyday shoppers who want fresh, minimally processed dairy, meat, eggs and produce, such as raw milk, grass-fed beef, and pasture-raised, corn- and soy-free eggs.
- **Travelers** who want to keep eating this way while out of town.

**Secondary: Local farms (external)**
- Small, direct-to-consumer farms that want more visibility and customers without paying listing fees or commissions.
- In version 1, farms are **listed passively** from public data. They don't use the app directly.

## 2. Job to be Done

"Help me find a farm within *X* miles of where I am, or of a city or ZIP code I choose, that sells the specific food I want, so I can go buy it."

## 3. Benefit

### 3.1 Customer value

- **Shoppers:** a fast, free way to find fresh, high-quality food nearby, at home or on the road, without falling back on processed supermarket food.
- **Farms:** free discovery by new local and visiting customers, which leads to more visits and sales, with no fees or commission.

### 3.2 Business value

NeighborFarm is a **non-commercial project** for a school entrepreneurship competition. It generates no revenue. Its value is:
- **Competition:** a complete, working demo that shows a real problem being solved, backed by real nationwide data.
- **Community:** steering spending toward local farms rather than large chains.

Measured by coverage at the competition, then by users and visits after it (see §6).

### 3.3 Brand impact

NeighborFarm should feel **user-friendly, local, free and trustworthy**. It's an **everyday tool** for people who want to support their local farmers and buy high-quality produce and dairy, not a commercial marketplace.

## 4. Problem

- **Finding farms is hard:** shoppers don't know where local farms are or what each one sells, so they default to supermarkets that mostly stock processed food.
- **Farms go unseen:** farms selling high-quality products lose sales to large chains.
- **Worse when traveling:** in an unfamiliar town, people have no starting point and settle for processed options.
- **Raw milk confusion:** sale rules differ by state, and many people don't know whether or where they can legally buy it.
- **Early evidence:** comments on TikTok videos about raw milk show people saying they don't know where to buy it, or that it's unavailable in their state (informal; not quantified).

**When it happens:** when a shopper wants a specific high-quality item and doesn't know where to get it nearby, especially away from home.

## 5. Solution

A free mobile app. It finds farms within a radius of the user's location, or a city or ZIP code they enter, and filters them by the foods they sell. Results appear on a map and in a list, and each farm has a page with details. Farm data comes from public sources, so farms don't have to sign up or pay.

### 5.1 Benchmark Analysis

| | **Localize** (existing) | **NeighborFarm** |
|---|---|---|
| Find local farms | Yes | Yes |
| Browse by food | Yes: shop across 20+ categories | Yes: filter farms by food type (raw milk, beef, eggs, vegetables, etc.) |
| Buy in the app | Yes: order and pay the farm directly in the app | No: users get directions and buy in person (out of scope) |
| Payment | Stored-value card loaded with money for purchases | None: no money moves through the app |
| Cost to farms | ⚠️ TBD — 待补充 (to confirm) | **Free, no commission** |
| Raw milk legality guidance | ⚠️ TBD — 待补充 (to confirm) | **Yes**: state-law notice with nearest-legal-state search |
| Farm coverage | ⚠️ TBD — 待补充 | Nationwide from public data (USDA + OSM, checked with Google Places); farms don't need to sign up |

**Positioning:** Localize is an **online marketplace**: users shop and pay through the app. NeighborFarm is a **free discovery tool**: it finds the farm and sends you there to buy. Its strengths:
1. **Free for farms, with no commission or sign-up.** Farms are listed from public data, so coverage doesn't depend on farms joining.
2. **No cards, no checkout, no money in the app.** That makes it lighter and simpler for everyday use.
3. **Raw milk legality guidance**, including the nearest state where it's sold.

> Food-category browsing is **not** a differentiator, because Localize has it too. Lead with points 1–3.
> ⚠️ TBD — 待补充: check whether Localize charges farms fees or commission. That confirms point 1.

### 5.2 Before/After Comparison

| | Before | After |
|---|---|---|
| Finding a farm | Word of mouth, chance, or general web searches | Search by distance and food type and see results on a map |
| Knowing what a farm sells | Call ahead or show up | Food types shown on the farm page and usable as filters |
| Traveling | No starting point; settle for processed food | Search the destination by city or ZIP code |
| Raw milk | Unsure whether it's legal locally | Told the state's rule and offered the nearest state that sells it |
| Farms | Paid listings, or not online at all | Listed free from public data |

### 5.3 Scope (In / Out)

| In Scope (Phase 1 — competition demo) | Out of Scope (this version) |
|---|---|
| Location-based farm search (default radius 20 mi) | Ordering and payments |
| City or ZIP code search when location is denied | User accounts and sign-in |
| Map view and list view of results | Farms claiming or editing their listing |
| Food-type filters, with a "Clear filters" button | Reviews written in the app (Google reviews shown only) |
| Empty state: offer to widen the search from 20 to 50 mi | Push notifications |
| Farm page: details, foods sold, hours, photos, reviews, directions | App Store / Google Play release |
| Farm database: 1,000+ farms, at least 20 per state, from USDA + OSM, checked with Google Places | |
| "Did you visit?" → "I visited" / "Not yet" on the farm page | |
| Raw milk legality notice + nearest-legal-state search | |

> Confirmed: everything above, including the "Did you visit?" button and the raw milk notice, is in Thursday's demo.

### 5.4 Phasing

| Phase | Scope | Goal | Dependencies |
|---|---|---|---|
| **Phase 1: Competition demo** (by Thu 2026-12-03) | Everything in §5.3 "In Scope" | Complete, working demo; 1,000+ farms listed across all 50 states | USDA API access, Google Places API key, Supabase project |
| **Phase 2: After the competition** | Candidates: real-user launch (TestFlight / store release), user accounts, farm claiming and editing, in-app reviews, notifications, ordering (to be decided) | Reach hundreds of active users; record farm visits | Phase 1; changes based on feedback |

## 6. Success Metrics

| Metric type | Metric | Target |
|---|---|---|
| **Core (Phase 1)** | Farms listed | **≥ 1,000** |
| **Core (Phase 1)** | States covered | All 50 states with farms; **46 of 50 with ≥ 20** (short: ND 12, AK 15, NV 15, WY 18). Result 2026-12-01: **6,157 farms** loaded |
| **Core (Phase 1)** | Demo completeness | Search, map and list, filters, farm pages, "Did you visit?" and the raw milk notice all work live on Thursday |
| **Core (Phase 2)** | Active users | Hundreds (⚠️ TBD — 待补充: exact number and deadline) |
| **Core (Phase 2)** | Farm visits ("I visited" taps) | ⚠️ TBD — 待补充 (self-reported, so treat as a minimum) |
| Observation (proposed) | Share of searches with at least one result | ⚠️ TBD — 待补充 |
| Observation (proposed) | Most-used food filters | Direction only; shows what demand looks like |

## 7. Risks & Mitigation

| Risk type | Risk | Mitigation |
|---|---|---|
| **Time** | Only 2 days until the competition | Freeze scope to §5.3. Build the core flow first (search → map/list → farm page), then filters, then visit tracking and raw milk. |
| **Time** | Live demo fails (wifi, API limits, crashes) | Record a backup screen video. Store farm data in Supabase so the demo doesn't depend on live USDA/OSM calls. |
| **Data** | Some states may have fewer than 20 farms in USDA data | Fill gaps from OSM. Check per-state counts with a query before Thursday. |
| **Data** | The same farm appears in USDA, OSM and Google Places | Match farms by name plus location (e.g. within ~100 m) and keep one record. |
| **Data** | Raw milk tracker is entered by hand from two websites (FTCLDF, RealMilk) | Store each state's rule type and the date last checked. Show a "laws vary, check local regulations" disclaimer. When the sources disagree, show the stricter rule. |
| **Technical / cost** | Google Places charges per request and limits data storage | Fetch Places details only when a farm page opens. Store just the place ID. Set API usage caps. |
| **Technical** | Without accounts, "I visited" taps can be repeated or faked | Use an anonymous device ID and allow one visit per device per farm. |
| **Legal / trust** | Wrong raw-milk legality info | Disclaimer on every result; link to the sources. |

## 8. Feedback Loops

### 8.1 Stakeholders Feedback

- **Key stakeholders:** the competitor (your friend), the developer (you), the competition judges, and people who see the presentation.
- **Tracks and documents feedback:** ⚠️ TBD — 待补充 (suggestion: one shared note or doc where all feedback from the presentation is written down).
- **Prioritizes feedback:** ⚠️ TBD — 待补充 (suggestion: judges' feedback first, then anything that blocks the core job of finding a farm that sells a given food).

### 8.2 A/B Testing

Not planned. There are no live users before the competition. ⚠️ TBD — 待补充 for Phase 2.

### 8.3 Before/After Data

There's no "before" data, since this is a new product. Phase 2 tracks a baseline from launch: active users, searches, filter use, and "I visited" taps.

## 9. Product Requirements

High-level only; the full detail goes in the PRD.

1. **Search:** use the device location, with a city or ZIP code as a fallback. Default radius 20 mi; offer 50 mi when nothing is found.
2. **Results:** map and list views of the same results, sorted by distance.
3. **Filters:** choose one or more food types (raw milk, beef, eggs, vegetables, etc., based on USDA product data). Show "Clear filters" whenever filters are on.
4. **Farm page:** name, distance, foods sold, address, hours, photos, reviews (Google Places), a "Get directions" button, and a "Did you visit?" button.
5. **Visit tracking:** "Did you visit?" opens a menu with "I visited" and "Not yet". Recorded anonymously per device.
6. **Raw milk:** if the user's state bans retail raw milk sales, show a notice and offer to search the nearest state that sells it.
7. **Data:** Supabase (PostgreSQL + PostGIS) stores the combined farm records. USDA is the main list; OSM fills gaps and adds hours; Google Places checks farms and supplies photos and reviews.
8. **Tech stack:** React Native + Expo (TypeScript), Supabase.

## 10. UI/UX Requirements

High-level only; the full detail goes in the PRD.

- **Tone:** user-friendly, local, free, trustworthy. Plain language and a calm, natural look.
- **Main flow:** open the app → nearby farms appear right away (or a prompt for a city or ZIP code) → filter → tap a farm → see its details and get directions. Aim for **3 taps or fewer** to reach a farm page.
- **Map/list toggle:** easy to switch, with results in sync.
- **States to design:** loading, empty (offer 50 mi), location denied (city/ZIP entry), API error, and filters active (with "Clear filters").
- **Trust cues:** show the data source and when it was last checked on farm pages, and a disclaimer on raw milk results.
