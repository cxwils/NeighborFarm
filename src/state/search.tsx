import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MAX_RADIUS, getRawMilkLaw, nearestLegalRaw, searchFarms } from '@/lib/api';
import { canAskLocationAgain, getCurrentCenter, hasLocationPermission, requestLocationPermission } from '@/lib/location';
import type { Farm, Product, SearchCenter } from '@/lib/types';

export const DEFAULT_RADIUS = 20;
export const RADIUS_STEPS = [5, 10, 50, 75, 100];

type RawProduct = 'raw_milk' | 'raw_dairy';
export type Mode = { kind: 'normal' } | { kind: 'nearestLegal'; state: string; product: RawProduct };
export type RawNotice =
  | { kind: 'banned'; state: string; product: RawProduct; nearestState: string | null; nearestMiles: number | null }
  | { kind: 'restricted'; state: string; product: RawProduct; detail: string | null };
// 'ask' = not granted yet: the home screen explains why before the system prompt appears.
export type LocationStatus = 'checking' | 'ask' | 'granted' | 'denied';

interface SearchState {
  locationStatus: LocationStatus;
  canAskAgain: boolean;
  center: SearchCenter | null;
  radius: number;
  products: Product[];
  mode: Mode;
  results: Farm[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  rawNotice: RawNotice | null;
  setCenter: (c: SearchCenter) => void;
  locateMe: () => Promise<boolean>;
  setRadius: (miles: number) => void;
  expandRadius: (by: number) => void;
  toggleProduct: (p: Product) => void;
  setProducts: (p: Product[]) => void;
  clearProducts: () => void;
  retry: () => void;
  dismissRawNotice: () => void;
  searchNearestLegal: () => void;
  exitNearestLegal: () => void;
  farmById: (id: string) => Farm | undefined;
}

const Ctx = createContext<SearchState | null>(null);

export function useSearch(): SearchState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSearch must be used inside <SearchProvider>');
  return v;
}

const rawProductOf = (products: Product[]): RawProduct | null =>
  products.includes('raw_milk') ? 'raw_milk' : products.includes('raw_dairy') ? 'raw_dairy' : null;

export function SearchProvider({ children }: { children: ReactNode }) {
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('checking');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [center, setCenterState] = useState<SearchCenter | null>(null);
  const [radius, setRadiusState] = useState(DEFAULT_RADIUS);
  const [products, setProducts] = useState<Product[]>([]);
  const [mode, setMode] = useState<Mode>({ kind: 'normal' });
  const [results, setResults] = useState<Farm[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawNotice, setRawNotice] = useState<RawNotice | null>(null);
  const [attempt, setAttempt] = useState(0);
  const dismissed = useRef(new Set<string>());
  const seen = useRef(new Map<string, Farm>());
  const requestId = useRef(0);

  // ── Location (PRD S1); fall back to city/ZIP (S5) ──
  const locateMe = useCallback(async () => {
    setLocationStatus('checking');
    try {
      if ((await requestLocationPermission()) !== 'granted') {
        setLocationStatus('denied');
        setCanAskAgain(await canAskLocationAgain());
        return false;
      }
      const c = await getCurrentCenter();
      setLocationStatus('granted');
      setCenterState(c);
      setMode({ kind: 'normal' });
      return true;
    } catch {
      setLocationStatus('denied');
      return false;
    }
  }, []);

  // On launch, only use location if it was already allowed. Otherwise wait for the user to tap
  // "Use my location" after reading why (privacy: no unexplained permission prompt).
  useEffect(() => {
    hasLocationPermission()
      .then((granted) => { if (granted) void locateMe(); else setLocationStatus('ask'); })
      .catch(() => setLocationStatus('ask'));
  }, [locateMe]);

  // ── Search whenever the inputs change ──
  useEffect(() => {
    if (!center) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    const run = mode.kind === 'nearestLegal'
      ? nearestLegalRaw(center.lat, center.lng, mode.product)
      : searchFarms(center.lat, center.lng, radius, products);
    run
      .then((farms) => {
        if (id !== requestId.current) return; // a newer search started; ignore this one
        farms.forEach((f) => seen.current.set(f.id, f));
        setResults(farms);
        setTotalCount(farms[0]?.total_count ?? farms.length);
      })
      .catch(() => { if (id === requestId.current) setError("Couldn't load farms. Check your connection."); })
      .finally(() => { if (id === requestId.current) setLoading(false); });
  }, [center, radius, products, mode, attempt]);

  // ── Raw milk legality notice (PRD §4.1 "Raw Milk Notice") ──
  useEffect(() => {
    const product = rawProductOf(products);
    const state = center?.stateCode;
    if (!product || !state || mode.kind !== 'normal') { setRawNotice(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const law = await getRawMilkLaw(state);
        if (cancelled || !law) { if (!cancelled) setRawNotice(null); return; } // state not filled in yet → no notice
        const rule = product === 'raw_milk' ? law.raw_milk_rule : law.raw_dairy_rule;
        if (rule === 'restricted') { setRawNotice({ kind: 'restricted', state, product, detail: law.rule_detail }); return; }
        if (rule !== 'banned' || dismissed.current.has(`${state}|${product}`)) { setRawNotice(null); return; }
        const nearby = center ? await nearestLegalRaw(center.lat, center.lng, product) : [];
        if (cancelled) return;
        setRawNotice({ kind: 'banned', state, product, nearestState: nearby[0]?.state ?? null, nearestMiles: nearby[0]?.distance_miles ?? null });
      } catch {
        if (!cancelled) setRawNotice(null); // never block the search because the law lookup failed
      }
    })();
    return () => { cancelled = true; };
  }, [products, center, mode.kind]);

  const value = useMemo<SearchState>(() => ({
    locationStatus, canAskAgain, center, radius, products, mode, results, totalCount, loading, error, rawNotice,
    setCenter: (c) => { setCenterState(c); setMode({ kind: 'normal' }); },
    locateMe,
    setRadius: (m) => setRadiusState(Math.min(Math.max(m, 1), MAX_RADIUS)),
    expandRadius: (by) => setRadiusState((r) => Math.min(r + by, MAX_RADIUS)),
    toggleProduct: (p) => setProducts((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p])),
    setProducts,
    clearProducts: () => { setProducts([]); setMode({ kind: 'normal' }); },
    retry: () => setAttempt((a) => a + 1),
    dismissRawNotice: () => {
      if (rawNotice) dismissed.current.add(`${rawNotice.state}|${rawNotice.product}`);
      setRawNotice((n) => (n?.kind === 'banned' ? null : n));
    },
    searchNearestLegal: () => {
      if (rawNotice?.kind !== 'banned' || !rawNotice.nearestState) return;
      dismissed.current.add(`${rawNotice.state}|${rawNotice.product}`);
      setMode({ kind: 'nearestLegal', state: rawNotice.nearestState, product: rawNotice.product });
      setRawNotice(null);
    },
    exitNearestLegal: () => setMode({ kind: 'normal' }),
    farmById: (id) => seen.current.get(id),
  }), [locationStatus, canAskAgain, center, radius, products, mode, results, totalCount, loading, error, rawNotice, locateMe]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
