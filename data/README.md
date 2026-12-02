# Farm data

## raw/ (git-ignored)
USDA Local Food Portal downloads (On-farm Market, CSA). Don't commit.

## manual_farms.csv: farms entered by hand (e.g. from GetRawMilk.com)
One row per farm. Delete the example row.

| Column | How to fill |
|---|---|
| name, address, city, state, zip | From the listing. `state` = 2 letters (CA). |
| lat, lng | Google Maps → right-click the farm → click the numbers at the top to copy (e.g. `34.0522, -118.2437`). |
| products | Tags separated by `;` — any of: `raw_milk` `raw_dairy` `milk` `eggs` `beef` `pork` `poultry` `vegetables` `fruit` `honey`. (`raw_milk` automatically adds `milk`.) |
| website | The farm's own site, if listed. |
| source_url | The GetRawMilk listing page you copied from (used for credit). |
| notes | Optional. |
| location_approx | `yes` if there is no street address and lat/lng is just the town center (the app then shows "Approximate area — contact the farm" and a Call button instead of Get directions). Otherwise leave blank. |

Tips: use only **farms** (not grocery stores). If an address/name has a comma, wrap the cell in quotes — Excel/Google Sheets do this automatically when you save as CSV.
