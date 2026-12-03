# NeighborFarm Privacy Policy

**Effective date:** December 2, 2026

NeighborFarm is a free app that helps people find local farms. It is a non-commercial student project. We built it to collect as little about you as possible: **no accounts, no names, no email addresses, no ads, and no analytics or tracking.**

## The short version

- 📍 **Your location is used only to find nearby farms.** It's rounded to about half a mile (~1 km) on your phone before it's used, and **we never save it.**
- 🔍 **Cities and ZIP codes you type** are sent to OpenStreetMap to find them on the map. We don't save them.
- ✅ **"Did you visit?" answers** are saved with a random ID, not your name. We keep only the date, delete answers after 12 months, and you can erase yours at any time in the app.
- 🚫 We **don't sell or share** your information, and we don't use it for advertising.

## What we collect and why

### 1. Your location (only if you allow it)
- **What:** your phone's location, **rounded to 2 decimal places (about half a mile / 1 km)** before the app uses it. Exact GPS coordinates never leave the app.
- **Why:** to show farms within the distance you choose, and to look up which state you're in so we can show that state's raw milk rules.
- **Stored?** **No.** The rounded location is sent to our database host (Supabase) with each search, used to calculate distances, and then discarded. Our database has no table for searches or locations.
- **Your choice:** location is optional. You can deny it and type a city or ZIP code instead, or turn it off at any time in your phone's settings.

### 2. Cities and ZIP codes you type
- **What:** the text you enter (for example "90012" or "Los Angeles, CA").
- **Why:** to find that place on the map.
- **Stored?** **Not by us.** The text is sent to OpenStreetMap's Nominatim service, which turns it into a map location (see "Services we use").

### 3. "Did you visit?" answers
- **What:** when you answer "I visited" or "Not yet" on a farm page, we save **a random device ID, the farm, your answer, and the date** (not the time).
- **The device ID** is a random code created on your phone the first time you answer. It is not linked to your name, phone number, Apple/Google account, or advertising ID.
- **Why:** to count how many people actually visit local farms through the app, which is how we measure whether NeighborFarm helps farms.
- **Stored?** Yes, for up to **12 months**, then deleted automatically.
- **Your choice:** answering is optional. To erase your answers at any time, go to **Privacy → Reset my visit data** in the app. This deletes all of your answers from our database and gives your phone a new random ID.

### What we do **not** collect
Names, email addresses, phone numbers, contacts, photos, payment information, advertising IDs, or a history of your searches. There are no accounts, no ads, and no analytics or tracking tools in the app.

## Services we use
These services process limited data so the app can work. Each has its own privacy policy.

| Service | What it receives | Why |
|---|---|---|
| **Supabase** (database host) | Rounded location with each search; "Did you visit?" answers; standard technical request logs (such as IP address and time), kept for a limited time by Supabase | Finding farms and storing visit answers |
| **OpenStreetMap Nominatim** | City/ZIP text you type, and your IP address | Finding places on the map |
| **Apple or Google** (your phone's maps and location services) | The map area you're viewing; your rounded location, to determine your state | Drawing the map; raw milk rules |
| **Apple Maps / Google Maps, farm websites** | Whatever you open when you tap "Get directions," "View listing," or a farm's website | Directions and farm information |
| **Expo Go** (during testing and demos) | Standard app-platform data | NeighborFarm currently runs inside Expo Go |

We don't sell, rent, or share your information with anyone else.

## Farm information
Farm listings come from public sources: the USDA Local Food Directories, OpenStreetMap (© OpenStreetMap contributors), and GetRawMilk.com. Farm owners who want a listing corrected or removed can contact us (below).

## Children
NeighborFarm is a general-audience app and is not directed at children under 13. We don't knowingly collect personal information from children. Since the app has no accounts, the only data it keeps is the anonymous visit answers described above, which you can erase at any time.

## Security
The app can only **read** farm and law information. It cannot read or change anyone's visit answers directly: answers can only be added through a function that checks them, and erased by the phone that created them. Our database keys that allow changes are never included in the app.

## Changes to this policy
If we change this policy, we'll update the effective date above and the copy in the app.

## Contact
Questions, comments, or concerns about privacy, or a request about farm listings:
**gatorchristian@gmail.com**
