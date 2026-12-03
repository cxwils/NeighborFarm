import * as Location from 'expo-location';
import { STATES, toStateCode } from './states';
import type { SearchCenter } from './types';

export type PermissionResult = 'granted' | 'denied';

export async function requestLocationPermission(): Promise<PermissionResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted' ? 'granted' : 'denied';
}

export async function canAskLocationAgain(): Promise<boolean> {
  const p = await Location.getForegroundPermissionsAsync();
  return p.status === 'granted' || p.canAskAgain;
}

/**
 * Privacy: round to 2 decimal places (~1 km / 0.7 mi) before the location is used anywhere.
 * A 20-mile farm search doesn't need more precision, so exact GPS never leaves this function.
 */
export const roundCoord = (n: number) => Math.round(n * 100) / 100;

export async function hasLocationPermission(): Promise<boolean> {
  return (await Location.getForegroundPermissionsAsync()).status === 'granted';
}

export async function getCurrentCenter(): Promise<SearchCenter> {
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const lat = roundCoord(pos.coords.latitude);
  const lng = roundCoord(pos.coords.longitude);
  let stateCode: string | null = null;
  try {
    const [addr] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    stateCode = toStateCode(addr?.region);
  } catch {
    // Reverse geocoding is only needed for raw milk rules; the search still works without it.
  }
  return { lat, lng, label: 'Current location', stateCode, isCurrentLocation: true };
}

/**
 * City/ZIP → coordinates + state. Uses OpenStreetMap's free geocoder (works without location
 * permission on every platform, and returns the US state reliably).
 */
export async function geocodePlace(input: string): Promise<SearchCenter | null> {
  const q = input.trim().slice(0, 100);
  if (!q) return null;
  const params = new URLSearchParams({ format: 'jsonv2', limit: '1', countrycodes: 'us', addressdetails: '1' });
  if (/^\d{5}$/.test(q)) params.set('postalcode', q);
  else params.set('q', q);

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { 'User-Agent': 'NeighborFarm/0.1 (student project prototype)', 'Accept-Language': 'en' },
  });
  if (!res.ok) throw new Error(`Place lookup failed (HTTP ${res.status})`);
  const [hit] = (await res.json()) as {
    lat: string; lon: string;
    address?: { state?: string; 'ISO3166-2-lvl4'?: string; city?: string; town?: string; village?: string; hamlet?: string; postcode?: string };
  }[];
  if (!hit) return null;

  const a = hit.address ?? {};
  const stateCode = toStateCode(a['ISO3166-2-lvl4']?.replace('US-', '')) ?? toStateCode(a.state);
  const place = a.city ?? a.town ?? a.village ?? a.hamlet ?? (/^\d{5}$/.test(q) ? q : q.split(',')[0]);
  const label = stateCode && STATES[stateCode] ? `${place}, ${stateCode}` : place;
  return { lat: roundCoord(Number(hit.lat)), lng: roundCoord(Number(hit.lon)), label, stateCode, isCurrentLocation: false };
}
