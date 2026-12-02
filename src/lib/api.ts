import { supabase } from './supabase';
import type { Farm, Product, RawMilkLaw } from './types';

export const MAX_RADIUS = 250;
export const RESULT_LIMIT = 150;

export async function searchFarms(lat: number, lng: number, radiusMiles: number, products: Product[]): Promise<Farm[]> {
  const { data, error } = await supabase.rpc('search_farms', {
    p_lat: lat,
    p_lng: lng,
    p_radius_miles: Math.min(radiusMiles, MAX_RADIUS),
    p_products: products.length ? products : null,
    p_limit: RESULT_LIMIT,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as Farm[];
}

/** Nearest state where the product isn't banned, and its farms (nearest first). */
export async function nearestLegalRaw(lat: number, lng: number, product: 'raw_milk' | 'raw_dairy'): Promise<Farm[]> {
  const { data, error } = await supabase.rpc('nearest_legal_raw', { p_lat: lat, p_lng: lng, p_product: product, p_limit: RESULT_LIMIT });
  if (error) throw new Error(error.message);
  return (data ?? []) as Farm[];
}

/** Returns null when the state hasn't been filled in yet (then no notice is shown). */
export async function getRawMilkLaw(state: string): Promise<RawMilkLaw | null> {
  const { data, error } = await supabase.from('raw_milk_laws').select('state,raw_milk_rule,raw_dairy_rule,rule_detail').eq('state', state).maybeSingle();
  if (error) throw new Error(error.message);
  return data as RawMilkLaw | null;
}

export type VisitResponse = 'visited' | 'not_yet';

export async function getVisit(farmId: string, deviceId: string): Promise<VisitResponse | null> {
  const { data, error } = await supabase.rpc('get_visit', { p_farm_id: farmId, p_device_id: deviceId });
  if (error) throw new Error(error.message);
  return (data as VisitResponse | null) ?? null;
}

export async function recordVisit(farmId: string, deviceId: string, response: VisitResponse): Promise<void> {
  const { error } = await supabase.rpc('record_visit', { p_farm_id: farmId, p_device_id: deviceId, p_response: response });
  if (error) throw new Error(error.message);
}
