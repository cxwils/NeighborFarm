export type Product =
  | 'raw_milk' | 'raw_dairy' | 'milk' | 'eggs' | 'beef' | 'pork' | 'poultry' | 'vegetables' | 'fruit' | 'honey';

/** Filter chip order from PRD §4.1 S3. */
export const FILTERS: { id: Product; label: string; emoji: string }[] = [
  { id: 'raw_milk', label: 'Raw Milk', emoji: '🥛' },
  { id: 'raw_dairy', label: 'Raw Dairy', emoji: '🧈' },
  { id: 'milk', label: 'Milk', emoji: '🍼' },
  { id: 'eggs', label: 'Eggs', emoji: '🥚' },
  { id: 'beef', label: 'Beef', emoji: '🐄' },
  { id: 'pork', label: 'Pork', emoji: '🐖' },
  { id: 'poultry', label: 'Poultry', emoji: '🐔' },
  { id: 'vegetables', label: 'Vegetables', emoji: '🥕' },
  { id: 'fruit', label: 'Fruit', emoji: '🍎' },
  { id: 'honey', label: 'Honey', emoji: '🍯' },
];
export const productLabel = (p: string) => FILTERS.find((f) => f.id === p)?.label ?? p;
export const productEmoji = (p: string) => FILTERS.find((f) => f.id === p)?.emoji ?? '';

export type FarmType = 'csa' | 'on_farm_market' | 'farm_shop' | 'raw_milk_farm';
export const FARM_TYPES: Record<FarmType, { label: string; emoji: string; pin: string }> = {
  raw_milk_farm: { label: 'Raw milk farm', emoji: '🥛', pin: '#1E4F7A' },
  csa: { label: 'CSA farm share', emoji: '🧺', pin: '#2F6B3B' },
  on_farm_market: { label: 'On-farm market', emoji: '🏡', pin: '#9A5418' },
  farm_shop: { label: 'Farm shop', emoji: '🛒', pin: '#7A4E9C' },
};
export const farmTypeInfo = (t: FarmType | null | undefined) => (t ? FARM_TYPES[t] : { label: 'Local farm', emoji: '🌾', pin: '#2F6B3B' });

export interface Farm {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string;
  zip: string | null;
  lat: number;
  lng: number;
  products: Product[];
  description: string | null;
  phone: string | null;
  website: string | null;
  hours_text: string | null;
  source: 'usda' | 'osm' | 'getrawmilk' | 'manual';
  source_url: string | null;
  location_approx: boolean;
  farm_type: FarmType | null;
  google_place_id: string | null;
  last_checked: string | null;
  distance_miles: number;
  total_count?: number;
}

export interface SearchCenter {
  lat: number;
  lng: number;
  label: string;          // "Current location" or "Los Angeles, CA"
  stateCode: string | null;
  isCurrentLocation: boolean;
}

export type LawRule = 'retail_legal' | 'restricted' | 'banned';
export interface RawMilkLaw {
  state: string;
  raw_milk_rule: LawRule;
  raw_dairy_rule: LawRule;
  rule_detail: string | null;
}
