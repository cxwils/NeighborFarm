# Review Log

## 2026-12-01 — Problem Framing: NeighborFarm

**Thinnest sections**
- **Company benefit / success metrics:** the categories are clear (users, farm visits, farms listed), but the numbers and deadlines are loose ("hundreds"). There's no plan yet for measuring farm visits.
- **WHAT Problem:** no data or first-hand evidence (surveys, interviews, personal anecdotes) that shoppers struggle to find farms.
- **Differentiation:** Localize is the only competitor named; other alternatives (Google Maps, LocalHarvest-style directories, farmers markets) haven't been compared.

**Questions to ask earlier next time**
- Is this commercial, for a competition, or personal? Asking up front frames the company-benefit field from the start.
- What do shoppers use today, and have you talked to any shoppers or farmers about this problem?
- Does the farm data source include what each farm sells? Food filtering depends on it.

## 2026-12-01 — Problem Framing: NeighborFarm (revision 1)

**Filled in:** competition deadline (2026-12-03) and farm-coverage target (1,000 farms / 20 per state); TikTok comments as early evidence; empty state (20 → 50 miles) and "Clear filters"; city/ZIP fallback; three-source data plan; "I visited / Not yet" visit prompt; raw-milk ban notice with nearest-legal-state search.

**Corrected:** the user expected OSM Overpass to supply reviews and photos. It doesn't; Google Places does. The document was updated to reflect this.

**Still thin**
- Evidence is informal (TikTok comments). A count or a few screenshots would make it stronger for judges.
- User and visit metrics can't be measured before the competition, so coverage is the only success metric for Thursday.
- Open risks: whether USDA data includes product types, the source for raw-milk laws, Google Places cost and data-storage terms.

**Ask earlier next time:** the deadline. It changes which metrics can actually be measured.

## 2026-12-01 — Problem Framing: NeighborFarm (revision 2)

**Resolved:** USDA data includes what each farm sells, so the food filters are covered. Raw-milk rules come from the FTCLDF Raw Milk Map and RealMilk's state-by-state map. The visit prompt is a "Did you visit?" button on the farm page that opens an "I visited" / "Not yet" menu.

**Remaining:** matching the same farm across sources and refresh frequency; who keeps the raw-milk tracker up to date and what happens when the sources disagree. Visit counts are self-reported, so treat them as a minimum.

## 2026-12-01 — SRD: NeighborFarm V0.1

**Thinnest sections**
- §5.1 Benchmark: Localize's fees, filters and coverage haven't been confirmed. Judges may ask.
- §6 Phase 2 targets: user and visit numbers have no specific target or deadline.
- §8.1 How feedback is recorded and prioritized: not yet decided (suggestions given).

**Open question:** whether the "Did you visit?" button and the raw milk notice are in Thursday's demo or Phase 2.

**Ask earlier next time:** Thursday's demo checklist versus the full feature list. Ask both questions together so the scope is clear from the start.

## 2026-12-01 — SRD: NeighborFarm V0.1 (revision 1)

**Resolved:** the "Did you visit?" button and the raw milk notice are confirmed for Thursday's demo. Localize: farm finder plus marketplace (20+ categories, in-app purchase, stored-value card).
**Finding:** filtering by food is not a differentiator. Positioning is now: free and no commission for farms, no money in the app, raw milk legality guidance.
**Still open:** whether Localize charges farms.

## 2026-12-01 — PRD: NeighborFarm V0.1

**Thinnest sections**
- §4.2 product-tag mapping: depends on the real values in the USDA product field. The "raw" detection rules are a guess until the data has been checked.
- Maximum radius and result limit: proposed (250 mi, 200 results), not yet confirmed.
- §5.1 event tracking: only visits are tracked in Phase 1.

**Assumptions to confirm**
- "Milk" (not labeled raw) is shown as a tag on the farm page but is not a filter chip.
- Multiple filters use OR logic (farm sells any selected food).
- "Restricted" states (on-farm only, herd share) get an info banner, not the ban notice.

**Ask earlier next time:** sample rows of the real source data before writing tag rules.

## 2026-12-01 — PRD: NeighborFarm V0.2

**Decided:** "Milk" is a filter chip; multiple filters require all foods (AND); restricted states get the softer info banner; max radius 250 mi; result limit 150.
**Watch:** AND logic plus sparse rural data means more empty results. Test the demo location with 2–3 filters on.

## 2026-12-01 — Data load

**Loaded:** 6,157 farms (USDA 6,099 · OpenStreetMap 43 · GetRawMilk 15). All 50 states have farms; 46 of 50 have 20 or more (short: ND 12, AK 15, NV 15, WY 18). **Pitch line:** "6,157 farms, with 20+ in 46 of 50 states."
**Changes:** OSM places that aren't farms (grocery stores, restaurants, farmers markets) are filtered out. Phone numbers were removed from the hand-entered CSV because the repo is public, so approximate-location farms link to their website or listing instead of "Call farm".
**Demo check (LA):** Raw Milk filter → 1 farm at 20 mi, 2 at 70 mi, 4 at 120 mi. Other filters are thin in LA (Eggs: 1 farm within 70 mi).

## 2026-12-02 — Demo polish (honest pre-demo review)

**Verdict before changes:** not demo-ready. It had never been run on a phone (now tested by the user and working), the raw milk notice couldn't fire because the law table was empty, most farm cards said "Food info not listed", and it had no branding.
**Done:** a 50-state raw milk law table from FTCLDF + RealMilk (stricter reading when they disagree; "pet food only" = banned for people → 9 banned states incl. NV, FL); farm types on every card, pin and page; food emoji; a mini map on farm pages; a brand header and app icon.
**Deferred:** Google photos and reviews (billing and server setup is too risky before Thursday). The Expo patch updates and the splash-screen package are blocked by a react / react-dom peer conflict, so the project was left on its last working versions.
**Verify before demo:** the CA and NV rows in raw_milk_laws.

## 2026-12-02 — Privacy review

**Found:** exact GPS coordinates were sent with every search; visit answers (device ID + farm + exact time) were kept forever; the system location prompt appeared with no in-app explanation; there was no privacy policy (the app stores require one for location apps).
**Fixed:** coordinates are rounded to 2 decimals (~1 km) on the phone, with a second rounding before any API call; visit answers keep the date only, are purged after 12 months, and can be erased with "Reset my visit data" (`forget_device` + new device ID); a location explanation is shown before the prompt; a Privacy screen in the app, `PRIVACY.md` in the repo, and a privacy section in the README. Contact: gatorchristian@gmail.com (chosen by the owner to be public).
**Not claimed:** that Supabase or OpenStreetMap keep no logs. The policy says they keep their own short-lived technical logs.
