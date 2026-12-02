// Pure helpers for turning raw farm listings into NeighborFarm records.
// Kept free of I/O so they can be unit-tested (see scripts/farm-data.test.mts).

export const PRODUCT_TAGS = [
  'raw_milk', 'raw_dairy', 'milk', 'eggs', 'beef', 'pork', 'poultry', 'vegetables', 'fruit', 'honey',
] as const;
export type ProductTag = (typeof PRODUCT_TAGS)[number];

export const STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho',
  IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming',
};
const STATE_BY_NAME = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v.toLowerCase(), k]));

export function toStateCode(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s.trim();
  if (/^[A-Za-z]{2}$/.test(t) && STATES[t.toUpperCase()]) return t.toUpperCase();
  return STATE_BY_NAME[t.toLowerCase()] ?? null;
}

/** "123 Farm Rd, Harvard, Illinois 60033" → { street, city, state: 'IL', zip } */
export function parseUsdaAddress(addr: string): { street: string | null; city: string | null; state: string | null; zip: string | null } {
  const parts = addr.split(',').map((p) => p.trim()).filter(Boolean).filter((p) => !/^(usa?|united states.*)$/i.test(p));
  for (let i = parts.length - 1; i >= 0; i--) {
    const m = parts[i].match(/^(.*?)\s*(\d{5})(?:-\d{4})?$/);
    const statePart = (m ? m[1] : parts[i]).trim();
    const state = toStateCode(statePart);
    if (state) {
      const zip = m ? m[2] : (parts[i + 1]?.match(/^\d{5}/)?.[0] ?? null);
      const city = i >= 1 ? parts[i - 1] : null;
      const street = i >= 2 ? parts.slice(0, i - 1).join(', ') : null;
      return { street, city, state, zip };
    }
  }
  return { street: null, city: null, state: null, zip: null };
}

// ─── Food tagging ───────────────────────────────────────────────────────────
// Free text (descriptions, OSM tags). Conservative on purpose: a missing tag only
// hides a farm from one filter, but a wrong tag sends someone on a wasted drive.
const TEXT_RULES: [ProductTag, RegExp][] = [
  ['raw_milk', /\braw\s+(?:(?:a2(?:\/a2)?|cow|cow's|goat|goat's|sheep|sheep's|jersey|buffalo)\s+)?milk\b/i],
  ['raw_dairy', /\braw\s+(?:(?:cow|goat|sheep|milk)\s+)?(?:cheeses?|butter|cream|kefir|yogh?urt)\b/i],
  ['milk', /\b(?:milk|dairy|creamery)\b(?!\s*(?:soap|lotion|bath|candle))/i],
  ['eggs', /\beggs?\b/i],
  ['beef', /\b(?:beef|veal)\b/i],
  ['pork', /\b(?:pork|hogs?|pigs?)\b/i],
  ['poultry', /\b(?:poultry|chickens?|turkeys?|ducks?|geese|quail|cornish game hens?)\b(?!\s*(?:manure|coop|feed))/i],
  ['vegetables', /\b(?:vegetables?|veggies|fresh produce|produce stand|tomato(?:es)?|lettuce|squash|pumpkins?|sweet corn)\b/i],
  ['fruit', /\b(?:fruits?|apples?|orchards?|berry|berries|peach(?:es)?|cherr(?:y|ies)|citrus|oranges?|grapes?|melons?|pears?|plums?)\b/i],
  ['honey', /\b(?:honey(?!dew)|apiar(?:y|ies)|beekeep\w*)\b/i],
];

export function tagsFromText(text: string | null | undefined): Set<ProductTag> {
  const out = new Set<ProductTag>();
  if (!text) return out;
  for (const [tag, re] of TEXT_RULES) if (re.test(text)) out.add(tag);
  return finalizeTags(out);
}

/** USDA CSA spreadsheet: structured columns (much more reliable than free text). */
export function tagsFromCsa(cols: {
  products?: string; fruit?: string; vegetables?: string; poultry?: string; redmeat?: string;
}): Set<ProductTag> {
  const out = new Set<ProductTag>();
  const items = (cols.products ?? '').split(';').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (items.some((s) => s === 'eggs')) out.add('eggs');
  if (items.some((s) => s === 'honey')) out.add('honey');
  if (items.some((s) => s.startsWith('dairy products'))) out.add('milk');
  if (items.some((s) => s === 'fresh vegetables' || s === 'other fresh vegetables')) out.add('vegetables');
  if (items.some((s) => s === 'fresh fruits' || s === 'other fruits')) out.add('fruit');
  if (cols.fruit?.trim()) out.add('fruit');
  if (cols.vegetables?.trim()) out.add('vegetables');
  if (cols.poultry?.trim()) out.add('poultry');
  const meat = `${cols.redmeat ?? ''};${items.join(';')}`.toLowerCase();
  if (/beef|veal/.test(meat)) out.add('beef');
  if (/pork|hog|\bpigs?\b/.test(meat)) out.add('pork');
  if (items.some((s) => s === 'chicken' || s === 'turkey' || s === 'duck' || s === 'quail')) out.add('poultry');
  return finalizeTags(out);
}

/** OSM shop=farm tags: produce=*, and a few yes/no product keys. */
export function tagsFromOsm(tags: Record<string, string>): Set<ProductTag> {
  const text = [tags.produce, tags.products, tags.description, tags.name]
    .filter(Boolean).join(' ; ').replace(/[_;]/g, ' ');
  const out = tagsFromText(text);
  if (tags.milk === 'yes' || tags['produce:milk'] === 'yes') out.add('milk');
  if (tags.eggs === 'yes' || tags['produce:eggs'] === 'yes') out.add('eggs');
  if (tags.honey === 'yes') out.add('honey');
  return finalizeTags(out);
}

/**
 * OSM shop=farm is sometimes used for grocery stores, food stalls, etc. Keep an OSM place only if
 * it lists products or its name looks like a farm, and never if its name looks like a store.
 */
export function looksLikeFarm(tags: Record<string, string>): boolean {
  const name = tags.name ?? '';
  if (/\b(grocer(y|ies)|supermarket|store|restaurant|cafe|café|deli|taqueria|bakery|foods|farmers'? market|nursery)\b/i.test(name)) return false;
  if (tags.produce || tags.products) return true;
  return /\b(farms?|ranch(es)?|orchards?|gardens?|dairy|creamery|homestead|acres|apiar(y|ies)|vineyards?|berr(y|ies)|groves?|growers?|harvest|pastures?|meadows?|hollow)\b/i.test(name);
}

export function parseTagList(s: string): Set<ProductTag> {
  const out = new Set<ProductTag>();
  for (const t of s.split(';').map((x) => x.trim().toLowerCase()).filter(Boolean)) {
    if (!(PRODUCT_TAGS as readonly string[]).includes(t)) throw new Error(`Unknown product tag "${t}"`);
    out.add(t as ProductTag);
  }
  return finalizeTags(out);
}

/** Business rules from the PRD: raw milk always counts as Milk. */
export function finalizeTags(tags: Set<ProductTag>): Set<ProductTag> {
  if (tags.has('raw_milk')) tags.add('milk');
  return tags;
}

// ─── Geography & de-duplication ───────────────────────────────────────────

export function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8, r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough US bounds (incl. AK & HI). Fixes the common swapped-x/y mistake. */
export function cleanCoords(lat: number, lng: number): { lat: number; lng: number } | null {
  const ok = (a: number, b: number) => a >= 18 && a <= 72 && b >= -180 && b <= -65;
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    if (ok(lat, lng)) return { lat, lng };
    if (ok(lng, lat)) return { lat: lng, lng: lat };
  }
  return null;
}

export function normalizeName(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\b(the|llc|inc|co|company|farms?|ranch(es)?|family|dairy|orchards?|market|stand)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function sameFarm(a: { name: string; lat: number; lng: number }, b: { name: string; lat: number; lng: number }): boolean {
  const d = milesBetween(a.lat, a.lng, b.lat, b.lng);
  if (d > 1) return false;
  const na = normalizeName(a.name), nb = normalizeName(b.name);
  if (!na || !nb) return d < 0.05 && a.name.toLowerCase() === b.name.toLowerCase();
  return na === nb || ((na.includes(nb) || nb.includes(na)) && d < 0.25);
}

// ─── CSV (RFC 4180-ish: quotes, escaped quotes, commas/newlines in quotes) ─

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  const [hdr, ...body] = rows;
  return body.map((r) => Object.fromEntries(hdr.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

export function slug(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
