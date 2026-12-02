// NeighborFarm farm loader (PRD §4.4).
//
//   npm run farms:preview   → build + report only (nothing is uploaded)
//   npm run farms:upload    → build, report, then upsert into Supabase
//   add -- --no-osm         → skip the OpenStreetMap step (offline / faster)
//
// Sources, highest priority first (wins when the same farm appears twice):
//   1. data/manual_farms.csv               hand-entered (GetRawMilk etc.)
//   2. data/raw/csa_*.xlsx                 USDA CSA directory (structured products)
//   3. data/raw/onfarmmarket_*.xlsx        USDA On-farm Market directory
//   4. OpenStreetMap shop=farm             LA area + states short of 20 farms

import ExcelJS from 'exceljs';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import {
  STATES, cleanCoords, finalizeTags, milesBetween, parseCsv, parseTagList, parseUsdaAddress,
  looksLikeFarm, sameFarm, slug, tagsFromCsa, tagsFromOsm, tagsFromText, toStateCode, type ProductTag,
} from './lib/farm-data.mts';

const ARGS = new Set(process.argv.slice(2));
const UPLOAD = ARGS.has('--upload');
const USE_OSM = !ARGS.has('--no-osm');
const MIN_PER_STATE = 20;
const LA = { lat: 34.0522, lng: -118.2437 };
const TODAY = new Date().toISOString().slice(0, 10);

type Source = 'getrawmilk' | 'manual' | 'usda' | 'osm';
interface Farm {
  name: string; address: string | null; city: string | null; state: string; zip: string | null;
  lat: number; lng: number; products: Set<ProductTag>;
  description: string | null; phone: string | null; website: string | null; hours_text: string | null;
  source: Source; source_id: string; source_url: string | null;
  location_approx: boolean; last_checked: string | null; priority: number;
  farm_type: 'csa' | 'on_farm_market' | 'farm_shop' | 'raw_milk_farm' | null;
}

const cellText = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'object') {
    const o = v as { text?: unknown; result?: unknown; richText?: { text: string }[] };
    if (o.richText) return o.richText.map((r) => r.text).join('').trim();
    return String(o.text ?? o.result ?? '').trim();
  }
  return String(v).trim();
};
const clip = (s: string | null | undefined, n = 1000) => {
  const t = (s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? (t.length > n ? t.slice(0, n - 1) + '…' : t) : null;
};
const asDate = (s: string) => { const d = new Date(s); return Number.isNaN(+d) ? null : d.toISOString().slice(0, 10); };
const withHttp = (u: string) => (!u ? null : /^https?:\/\//i.test(u) ? u : `https://${u}`);
const log = (...a: unknown[]) => console.log(...a);

// ─── 1. Manual CSV ─────────────────────────────────────────────────────────
function loadManual(): Farm[] {
  const rows = parseCsv(readFileSync('data/manual_farms.csv', 'utf8'));
  const out: Farm[] = [];
  rows.forEach((r, i) => {
    const line = i + 2, where = `data/manual_farms.csv line ${line} (${r.name || 'no name'})`;
    if (/delete this row/i.test(r.name)) return;
    const c = cleanCoords(Number(r.lat), Number(r.lng));
    const state = toStateCode(r.state);
    if (!r.name || !c || !state) throw new Error(`${where}: needs name, valid lat/lng and a 2-letter state`);
    let products: Set<ProductTag>;
    try { products = parseTagList(r.products); } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); }
    const fromGetRawMilk = /getrawmilk/i.test(r.source_url) || products.has('raw_milk') || products.has('raw_dairy');
    out.push({
      name: r.name, address: r.address || null, city: r.city || null, state, zip: r.zip || null,
      lat: c.lat, lng: c.lng, products, description: clip(r.notes, 500), phone: r.phone || null,
      website: withHttp(r.website), hours_text: null,
      source: fromGetRawMilk ? 'getrawmilk' : 'manual', source_id: slug(`${r.name}-${r.city}-${state}`),
      source_url: r.source_url || (fromGetRawMilk ? 'https://www.getrawmilk.com' : null),
      location_approx: /^y(es)?$|^true$/i.test(r.location_approx ?? ''), last_checked: TODAY, priority: 3,
      farm_type: products.has('raw_milk') || products.has('raw_dairy') ? 'raw_milk_farm' : null,
    });
  });
  return out;
}

// ─── 2 & 3. USDA spreadsheets ─────────────────────────────────────────────
function findRaw(prefix: string): string {
  const f = readdirSync('data/raw').filter((n) => n.startsWith(prefix) && n.endsWith('.xlsx')).sort().pop();
  if (!f) throw new Error(`No data/raw/${prefix}*.xlsx found`);
  return `data/raw/${f}`;
}

async function loadUsda(kind: 'csa' | 'onfarm'): Promise<{ farms: Farm[]; skipped: Record<string, number> }> {
  const file = findRaw(kind === 'csa' ? 'csa_' : 'onfarmmarket_');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const hdr = (ws.getRow(1).values as unknown[]).slice(1).map((v) => cellText(v));
  const col = (name: string) => { const i = hdr.indexOf(name); return i < 0 ? 0 : i + 1; };
  const farms: Farm[] = [], skipped = { noCoords: 0, noState: 0, noName: 0 };

  ws.eachRow((row, i) => {
    if (i === 1) return;
    const get = (name: string) => { const c = col(name); return c ? cellText(row.getCell(c).value) : ''; };
    const name = get('listing_name');
    if (!name) { skipped.noName++; return; }
    const c = cleanCoords(Number(get('location_y')), Number(get('location_x')));
    if (!c) { skipped.noCoords++; return; }
    const addr = parseUsdaAddress(get('location_address'));
    if (!addr.state) { skipped.noState++; return; }
    const desc = get('listing_desc');

    let products: Set<ProductTag>;
    if (kind === 'csa') {
      products = tagsFromCsa({
        products: get('products'), fruit: get('product_fruit'), vegetables: get('product_vegetables'),
        poultry: get('product_poultryfowl'), redmeat: get('product_redmeat'),
      });
      tagsFromText(`${desc} ${get('products_otherdesc')}`).forEach((t) => products.add(t));
    } else {
      products = tagsFromText(desc);
    }
    // Names only add the safest tags ("X Creamery", "Y Honey Farm"); "Turkey Hill" ≠ poultry.
    const fromName = tagsFromText(name);
    (['milk', 'honey'] as const).forEach((t) => fromName.has(t) && products.add(t));
    finalizeTags(products);

    farms.push({
      name, address: addr.street, city: addr.city, state: addr.state, zip: addr.zip,
      lat: c.lat, lng: c.lng, products, description: clip(desc),
      phone: null, website: null, hours_text: null,
      source: 'usda', source_id: `${kind}:${get('listing_id')}`, source_url: null,
      location_approx: false, last_checked: asDate(get('update_time')), priority: kind === 'csa' ? 2 : 1,
      farm_type: kind === 'csa' ? 'csa' : 'on_farm_market',
    });
  });
  return { farms, skipped };
}

// ─── 4. OpenStreetMap (Overpass) ──────────────────────────────────────────
type OsmElement = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
const OVERPASS_SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const OSM_CACHE_FILE = 'data/osm-cache.json'; // git-ignored; delete it to re-fetch fresh OSM data
const osmCache: Record<string, OsmElement[]> = (() => {
  try { return JSON.parse(readFileSync(OSM_CACHE_FILE, 'utf8')); } catch { return {}; }
})();

async function overpass(query: string): Promise<OsmElement[]> {
  if (osmCache[query]) return osmCache[query];
  for (let attempt = 1; attempt <= 4; attempt++) {
    const server = OVERPASS_SERVERS[(attempt - 1) % OVERPASS_SERVERS.length];
    try {
      const res = await fetch(server, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'NeighborFarm/0.1 (student project prototype)' },
        body: 'data=' + encodeURIComponent(query),
        signal: AbortSignal.timeout(150_000),
      });
      if (res.ok) {
        const els = ((await res.json()) as { elements?: OsmElement[] }).elements ?? [];
        osmCache[query] = els;
        writeFileSync(OSM_CACHE_FILE, JSON.stringify(osmCache));
        return els;
      }
      log(`   Overpass HTTP ${res.status} from ${new URL(server).host}`);
    } catch (e) {
      log(`   Overpass error from ${new URL(server).host}: ${(e as Error).message}`);
    }
    if (attempt < 4) { log(`   retrying in ${10 * attempt}s…`); await new Promise((r) => setTimeout(r, 10_000 * attempt)); }
  }
  throw new Error('Overpass API unavailable — re-run later (finished areas are cached) or use --no-osm');
}

function osmToFarm(el: OsmElement, fallbackState: string): Farm | null {
  const t = el.tags ?? {};
  const c = cleanCoords(el.lat ?? el.center?.lat ?? NaN, el.lon ?? el.center?.lon ?? NaN);
  if (!t.name || !c || !looksLikeFarm(t)) return null;
  const state = toStateCode(t['addr:state']) ?? fallbackState;
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ') || null;
  return {
    name: t.name, address: street, city: t['addr:city'] ?? null, state, zip: t['addr:postcode']?.slice(0, 5) ?? null,
    lat: c.lat, lng: c.lng, products: tagsFromOsm(t), description: clip(t.description, 500),
    phone: t.phone ?? t['contact:phone'] ?? null, website: withHttp(t.website ?? t['contact:website'] ?? ''),
    hours_text: t.opening_hours ?? null,
    source: 'osm', source_id: `${el.type}/${el.id}`, source_url: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    location_approx: false, last_checked: TODAY, priority: 0,
    farm_type: 'farm_shop',
  };
}

async function loadOsm(shortStates: string[]): Promise<Farm[]> {
  const jobs: [string, string, string][] = [
    ['LA area (60 mi)', 'CA', `nwr["shop"="farm"]["name"](around:96560,${LA.lat},${LA.lng});`],
    ...shortStates.map((s): [string, string, string] => [s, s, `area["ISO3166-2"="US-${s}"]->.a; nwr["shop"="farm"]["name"](area.a);`]),
  ];
  const out: Farm[] = [];
  for (const [label, state, body] of jobs) {
    const query = `[out:json][timeout:120];(${body});out center tags;`;
    const cached = !!osmCache[query];
    const els = await overpass(query);
    const farms = els.map((e) => osmToFarm(e, state)).filter((f): f is Farm => !!f && !!STATES[f.state]);
    log(`   OSM ${label}: ${farms.length} named farm shops${cached ? ' (cached)' : ''}`);
    out.push(...farms);
    if (!cached) await new Promise((r) => setTimeout(r, 3000)); // be polite to the public Overpass server
  }
  return out;
}

// ─── De-duplicate (keep highest priority, merge in extra info) ────────────
function dedupe(all: Farm[]): { kept: Farm[]; merged: number } {
  const kept: Farm[] = [], grid = new Map<string, Farm[]>();
  const key = (lat: number, lng: number) => `${Math.floor(lat / 0.02)}:${Math.floor(lng / 0.02)}`;
  let merged = 0;
  for (const f of [...all].sort((a, b) => b.priority - a.priority)) {
    const [gy, gx] = key(f.lat, f.lng).split(':').map(Number);
    let dup: Farm | undefined;
    for (let dy = -1; dy <= 1 && !dup; dy++) for (let dx = -1; dx <= 1 && !dup; dx++)
      dup = grid.get(`${gy + dy}:${gx + dx}`)?.find((k) => sameFarm(k, f));
    if (dup) {
      merged++;
      f.products.forEach((t) => dup!.products.add(t));
      dup.address ??= f.address; dup.zip ??= f.zip; dup.city ??= f.city;
      dup.phone ??= f.phone; dup.website ??= f.website; dup.hours_text ??= f.hours_text; dup.description ??= f.description;
      finalizeTags(dup.products);
      continue;
    }
    kept.push(f);
    const k = key(f.lat, f.lng);
    grid.set(k, [...(grid.get(k) ?? []), f]);
  }
  return { kept, merged };
}

// ─── Report ────────────────────────────────────────────────────────────────
function report(farms: Farm[]) {
  const by = (fn: (f: Farm) => string) => farms.reduce<Record<string, number>>((m, f) => ((m[fn(f)] = (m[fn(f)] ?? 0) + 1), m), {});
  log(`\n══ RESULT: ${farms.length} farms ══`);
  log('By source:', by((f) => f.source));
  const perState = by((f) => f.state), perStateFood = farms.filter((f) => f.products.size).reduce<Record<string, number>>((m, f) => ((m[f.state] = (m[f.state] ?? 0) + 1), m), {});
  const short = Object.keys(STATES).filter((s) => (perState[s] ?? 0) < MIN_PER_STATE);
  log(`States covered: ${Object.keys(STATES).filter((s) => perState[s]).length}/50`);
  log(short.length ? `⚠ States under ${MIN_PER_STATE}: ${short.map((s) => `${s}=${perState[s] ?? 0}`).join(' ')}` : `✔ Every state has ≥ ${MIN_PER_STATE} farms`);
  log(`Farms with food info: ${farms.filter((f) => f.products.size).length}`);
  const tagCounts: Record<string, number> = {};
  farms.forEach((f) => f.products.forEach((t) => (tagCounts[t] = (tagCounts[t] ?? 0) + 1)));
  log('By food tag:', tagCounts);
  log('\nAround downtown LA (demo):');
  for (const r of [20, 70, 120, 250]) {
    const near = farms.filter((f) => milesBetween(LA.lat, LA.lng, f.lat, f.lng) <= r);
    log(`  ≤${r} mi: ${near.length} farms | with food info ${near.filter((f) => f.products.size).length} | raw milk ${near.filter((f) => f.products.has('raw_milk')).length}`);
  }
  return { perState, perStateFood, short };
}

// ─── Upload ────────────────────────────────────────────────────────────────
async function upload(farms: Farm[]) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !key.startsWith('sb_secret_')) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY (sb_secret_…) in .env.server.local');
  const sb = createClient(url, key, { auth: { persistSession: false } });

  const rows = farms.map((f) => ({
    name: f.name, address: f.address, city: f.city, state: f.state, zip: f.zip,
    location: `SRID=4326;POINT(${f.lng} ${f.lat})`, products: [...f.products].sort(),
    description: f.description, phone: f.phone, website: f.website, hours_text: f.hours_text,
    source: f.source, source_id: f.source_id, source_url: f.source_url,
    location_approx: f.location_approx, last_checked: f.last_checked, farm_type: f.farm_type,
  }));
  const BATCH = 200;
  for (let i = 0; i < rows.length; i += BATCH) {
    for (let attempt = 1; ; attempt++) {
      const { error } = await sb.from('farms').upsert(rows.slice(i, i + BATCH), { onConflict: 'source,source_id' });
      if (!error) break;
      // Network blips are worth retrying; data errors (bad column, constraint) are not.
      const transient = /fetch failed|ECONNRESET|timeout|50[234]/i.test(error.message);
      if (!transient || attempt === 4) throw new Error(`Upload failed at row ${i}: ${error.message}`);
      log(`   batch at row ${i} failed (${error.message}); retry ${attempt}/3 in ${3 * attempt}s…`);
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
    log(`   uploaded ${Math.min(i + BATCH, rows.length)}/${rows.length}`);
  }

  // Remove rows from earlier runs that are no longer in the data (e.g. now merged as duplicates).
  const want = new Set(rows.map((r) => `${r.source}|${r.source_id}`));
  const stale: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('farms').select('id,source,source_id').range(from, from + 999);
    if (error) throw new Error(error.message);
    data.forEach((r) => !want.has(`${r.source}|${r.source_id}`) && stale.push(r.id));
    if (data.length < 1000) break;
  }
  for (let i = 0; i < stale.length; i += 200) {
    const { error } = await sb.from('farms').delete().in('id', stale.slice(i, i + 200));
    if (error) throw new Error(error.message);
  }
  const { count } = await sb.from('farms').select('id', { count: 'exact', head: true });
  log(`✔ Supabase now has ${count} farms (${stale.length} stale rows removed)`);
}

// ─── Main ──────────────────────────────────────────────────────────────────
log('Reading manual farms…');
const manual = loadManual();
log(`   ${manual.length} farms`);
log('Reading USDA CSA…');
const csa = await loadUsda('csa');
log(`   ${csa.farms.length} farms (skipped: ${JSON.stringify(csa.skipped)})`);
log('Reading USDA On-farm Market…');
const onfarm = await loadUsda('onfarm');
log(`   ${onfarm.farms.length} farms (skipped: ${JSON.stringify(onfarm.skipped)})`);

let { kept } = dedupe([...manual, ...csa.farms, ...onfarm.farms]);
if (USE_OSM) {
  const counts = kept.reduce<Record<string, number>>((m, f) => ((m[f.state] = (m[f.state] ?? 0) + 1), m), {});
  const short = Object.keys(STATES).filter((s) => (counts[s] ?? 0) < MIN_PER_STATE);
  log(`Fetching OpenStreetMap farms (LA area + ${short.join(', ') || 'no short states'})…`);
  const osm = await loadOsm(short);
  kept = dedupe([...kept, ...osm]).kept;
}
const final = dedupe(kept);
log(`De-duplicated: ${final.merged} merged on final pass`);
report(final.kept);

writeFileSync('data/farms.preview.json', JSON.stringify(final.kept.map((f) => ({ ...f, products: [...f.products] })), null, 1));
log('\nWrote data/farms.preview.json (for checking; git-ignored)');

if (UPLOAD) { log('\nUploading to Supabase…'); await upload(final.kept); }
else log('Preview only — nothing uploaded. Run `npm run farms:upload` to load Supabase.');
