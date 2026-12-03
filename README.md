# 🌾 NeighborFarm

**Find farms near you that sell the fresh food you're looking for.**

NeighborFarm is a free mobile app that shows local farms within a chosen distance of you, or of any city or ZIP code, and lets you filter by what they sell: raw milk, eggs, beef, vegetables, honey and more. It is built for people who want fresh, minimally processed food, including travelers who want to keep eating that way away from home, and for small farms that want to be found without paying listing fees or commission.

---

## Features

- **Search by distance:** farms within 20 miles of your location by default. If nothing is nearby, widen the search with **+5 / +10 / +50 / +75 / +100** miles (up to 250).
- **City or ZIP search:** works without sharing your location, and lets travelers look ahead.
- **Map and list views:** pins are colored by farm type (🧺 CSA farm share · 🏡 on-farm market · 🛒 farm shop · 🥛 raw milk farm).
- **Food filters:** 🥛 Raw Milk · 🧈 Raw Dairy · 🍼 Milk · 🥚 Eggs · 🐄 Beef · 🐖 Pork · 🐔 Poultry · 🥕 Vegetables · 🍎 Fruit · 🍯 Honey. Choosing several shows farms that sell **all** of them.
- **Farm pages:** a mini map, farm type, foods sold, hours and description, plus **Get directions** (or **View listing** when a farm hasn't published a street address).
- **"Did you visit?":** an anonymous "I visited / Not yet" answer per device, used to measure real-world impact. No accounts.
- **Raw milk legality:** if raw milk is banned in your state, the app says so and offers to search the **nearest state where it's sold**. Partly legal states (on-farm only, herd shares, …) get an information banner instead.

### How it differs from existing apps
Marketplace apps such as Localize handle ordering and payment. NeighborFarm is a **free discovery tool**: it is **free for farms with no commission or sign-up**, **no money moves through the app**, and it gives **raw milk legal guidance**.

## Data

| | |
|---|---|
| Farms | **6,157** nationwide, in all 50 states (46 states have 20 or more) |
| With product details | ~1,600 |
| Raw milk sources | 20 (15 hand-entered + 5 found in USDA descriptions) |

**Sources and credits**
- **USDA Local Food Directories**: On-farm Market and CSA directories (usdalocalfoodportal.com)
- **OpenStreetMap**: farm shops, © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright)
- **GetRawMilk.com**: raw milk farm listings, entered by hand and credited on each farm page
- **Raw milk laws**: [Farm-to-Consumer Legal Defense Fund raw milk map](https://www.farmtoconsumer.org/raw-milk-nation-interactive-map/) and [RealMilk's legal map](https://www.realmilk.com/real-milk-legal-map/), checked 2026-12-02. Where the two disagree, the stricter reading is used, and "pet food only" counts as banned for people.

> ⚠️ Raw milk laws change and vary by state. The app shows them for guidance only; always check local regulations.

## Privacy

NeighborFarm collects as little as possible: **no accounts, ads, analytics or tracking.**
- Your location is **rounded to about half a mile on the phone** and used only to find nearby farms. It is **never saved.**
- Cities and ZIP codes you type go to OpenStreetMap to find them on the map. We don't save them.
- "Did you visit?" answers are stored with a **random device ID**, **date only**, are **deleted after 12 months**, and can be erased any time in **Privacy → Reset my visit data**.

Full policy: **[PRIVACY.md](PRIVACY.md)** · Questions: gatorchristian@gmail.com

## Tech stack

- **App:** React Native + Expo SDK 58 (TypeScript), Expo Router, `react-native-maps`, `expo-location`. Runs in **Expo Go**, with no custom build needed.
- **Backend:** Supabase (PostgreSQL + PostGIS). Distance search runs in database functions, and row-level security makes farms and laws read-only to the app.
- **Address lookup:** OpenStreetMap Nominatim.
- **Data loader:** Node.js 24 + TypeScript (`scripts/`).

## Getting started

### 1. Requirements
- Node.js 24+
- The **Expo Go** app on your phone (App Store / Google Play)
- A free **Supabase** project

### 2. Install
```bash
git clone https://github.com/cxwils/NeighborFarm.git
cd NeighborFarm
npm install
```

### 3. Set up the database
In Supabase → **SQL Editor**, run these files from `supabase/` **in this order**:
1. `schema.sql`: tables, search functions and security rules (already includes 002–006)
2. `seed_raw_milk_laws.sql`: raw milk rules for all 50 states

Files `002`–`006` are upgrades for databases created before those changes. A fresh setup doesn't need them.

### 4. Add your keys
Copy `.env.example` to `.env.local` and fill in your Supabase **Project URL** and **publishable** key (Project Settings → API Keys):
```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
```
> Never put the Supabase **secret** key in an `EXPO_PUBLIC_` variable: anything with that prefix is built into the app, where anyone can extract it.

### 5. Load the farms (optional: only needed for your own database)
1. Download the **On-farm Market** and **CSA** directories (Excel) from the USDA Local Food Portal into `data/raw/`.
2. Create `.env.server.local` (git-ignored) with:
   ```
   SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   ```
3. Run:
   ```bash
   npm run farms:preview   # build + report, uploads nothing
   npm run farms:upload    # load into Supabase
   ```
Hand-entered farms live in `data/manual_farms.csv`. The column guide is in `data/README.md`.

### 6. Run the app
```bash
npx expo start --tunnel
```
Scan the QR code with your phone's camera (iPhone) or with Expo Go (Android). `--tunnel` works on any network, including school or public Wi-Fi.

> The app is mobile-only: maps aren't supported in the web build.

## Tests
```bash
npm run test:data   # food tagging, address parsing, de-duplication, CSV parsing
npx tsc --noEmit    # type-check the app
```

## Project structure
```
src/app/            Screens (Expo Router): map/list, filters, city/ZIP, farm page
src/components/     Farm card, filter chip, empty state, raw milk notice
src/state/          Shared search state (location, radius, filters, results)
src/lib/            Supabase calls, location lookup, device ID, types, theme
supabase/           Database schema, upgrades and raw milk law data
scripts/            Farm data loader and its tests
data/               Hand-entered farms (raw downloads are git-ignored)
docs/               Problem Framing, SRD, PRD and review log
```

## Roadmap (after the competition)
- Farm photos and reviews (Google Places)
- Farms can claim and edit their own listing
- Wider raw milk coverage (with GetRawMilk's permission)
- App Store / Google Play release

## Documents
- [Problem Framing](docs/problem-framing.md): why this matters
- [SRD](docs/srd.md): solution, scope, metrics and risks
- [PRD](docs/prd.md): detailed product spec
