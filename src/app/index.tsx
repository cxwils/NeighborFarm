import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker, type Region } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { EmptyState } from '@/components/EmptyState';
import { FarmRow, displayProducts, tagWithEmoji } from '@/components/FarmRow';
import { farmTypeInfo } from '@/lib/types';
import { RawMilkBanNotice, RawMilkRestrictedBanner } from '@/components/RawMilkNotice';
import { RESULT_LIMIT } from '@/lib/api';
import { stateName } from '@/lib/states';
import { MIN_TOUCH, colors, radius as r, space } from '@/lib/theme';
import { useSearch } from '@/state/search';

const RADIUS_CHOICES = [10, 20, 50, 100, 250];

function regionFor(lat: number, lng: number, miles: number): Region {
  const latDelta = (miles * 2.2) / 69;
  return { latitude: lat, longitude: lng, latitudeDelta: latDelta, longitudeDelta: latDelta / Math.max(Math.cos((lat * Math.PI) / 180), 0.2) };
}

export default function Home() {
  const s = useSearch();
  const [view, setView] = useState<'map' | 'list'>('map');
  const [radiusOpen, setRadiusOpen] = useState(false);
  const mapRef = useRef<MapView>(null);
  const askedForPlace = useRef(false);
  const nearestMode = s.mode.kind === 'nearestLegal';

  // Location denied on launch → ask for a city/ZIP once (PRD S5).
  useEffect(() => {
    if (s.locationStatus === 'denied' && !s.center && !askedForPlace.current) {
      askedForPlace.current = true;
      router.push('/location');
    }
  }, [s.locationStatus, s.center]);

  // Re-frame the map only when the search AREA changes (place, radius, mode) — not after every
  // filter/result update, so the map never snaps back while someone is panning it.
  useEffect(() => {
    if (!s.center || view !== 'map' || nearestMode) return;
    mapRef.current?.animateToRegion(regionFor(s.center.lat, s.center.lng, s.radius), 400);
  }, [s.center, s.radius, nearestMode, view]);

  // Nearest-state mode: frame the user plus that state's farms once they load.
  const nearestKey = nearestMode ? s.results.map((f) => f.id).join(',') : '';
  useEffect(() => {
    if (!s.center || view !== 'map' || !nearestKey) return;
    mapRef.current?.fitToCoordinates(
      [{ latitude: s.center.lat, longitude: s.center.lng }, ...s.results.map((f) => ({ latitude: f.lat, longitude: f.lng }))],
      { edgePadding: { top: 60, right: 40, bottom: 60, left: 40 }, animated: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearestKey, view]);

  const summary = useMemo(() => {
    if (nearestMode && s.mode.kind === 'nearestLegal') {
      const d = s.results[0]?.distance_miles;
      return `${s.mode.product === 'raw_milk' ? 'Raw milk' : 'Raw dairy'} farms in ${stateName(s.mode.state)}${d != null ? ` · ${Math.round(d)} mi away` : ''}`;
    }
    if (s.totalCount > RESULT_LIMIT) return `Showing nearest ${RESULT_LIMIT} farms`;
    return `${s.results.length} farm${s.results.length === 1 ? '' : 's'} within ${s.radius} mi`;
  }, [nearestMode, s.mode, s.results, s.totalCount, s.radius]);

  const hasFilters = s.products.length > 0;
  const showEmpty = !!s.center && !s.loading && !s.error && s.results.length === 0;
  const openFarm = (id: string) => router.push({ pathname: '/farm/[id]', params: { id } });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.brandRow} accessibilityRole="header">
          <Text style={styles.brand}>🌾 NeighborFarm</Text>
          <Text style={styles.tagline}>Fresh food from farms near you</Text>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push('/privacy')} accessibilityRole="link" accessibilityLabel="Privacy" hitSlop={12}>
            <Text style={styles.privacyLink}>Privacy</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => router.push('/location')}
          style={styles.near}
          accessibilityRole="button"
          accessibilityLabel={`Searching near ${s.center?.label ?? 'nowhere yet'}. Change place`}
        >
          <Text style={styles.nearText} numberOfLines={1}>📍 Near: <Text style={styles.bold}>{s.center?.label ?? '…'}</Text> ▾</Text>
        </Pressable>

        <View style={styles.controls}>
          <Pressable onPress={() => router.push('/filters')} style={[styles.pill, hasFilters && styles.pillActive]} accessibilityRole="button"
            accessibilityLabel={`Filters${hasFilters ? `, ${s.products.length} selected` : ''}`}>
            <Text style={[styles.pillText, hasFilters && styles.pillTextActive]}>Filters{hasFilters ? ` (${s.products.length})` : ''}</Text>
          </Pressable>
          {hasFilters ? (
            <Pressable onPress={s.clearProducts} style={styles.pill} accessibilityRole="button" accessibilityLabel="Clear filters">
              <Text style={styles.pillText}>Clear</Text>
            </Pressable>
          ) : null}
          {!nearestMode ? (
            <Pressable onPress={() => setRadiusOpen((o) => !o)} style={styles.pill} accessibilityRole="button"
              accessibilityLabel={`Search radius ${s.radius} miles. Change radius`} accessibilityState={{ expanded: radiusOpen }}>
              <Text style={styles.pillText}>{s.radius} mi ▾</Text>
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => setView((v) => (v === 'map' ? 'list' : 'map'))} style={styles.pill} accessibilityRole="button"
            accessibilityLabel={view === 'map' ? 'Show list' : 'Show map'}>
            <Text style={styles.pillText}>{view === 'map' ? '≡ List' : '🗺 Map'}</Text>
          </Pressable>
        </View>

        {radiusOpen && !nearestMode ? (
          <View style={styles.radiusRow}>
            {RADIUS_CHOICES.map((m) => (
              <Pressable key={m} onPress={() => { s.setRadius(m); setRadiusOpen(false); }}
                style={[styles.pill, s.radius === m && styles.pillActive]} accessibilityRole="button"
                accessibilityState={{ selected: s.radius === m }} accessibilityLabel={`${m} miles`}>
                <Text style={[styles.pillText, s.radius === m && styles.pillTextActive]}>{m}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {nearestMode ? (
        <View style={styles.modeBar}>
          <Text style={styles.modeText} numberOfLines={2}>{summary}</Text>
          <Pressable onPress={s.exitNearestLegal} style={styles.modeBtn} accessibilityRole="button">
            <Text style={styles.modeBtnText}>Back to {s.center?.label}</Text>
          </Pressable>
        </View>
      ) : null}
      {s.rawNotice?.kind === 'restricted' ? <RawMilkRestrictedBanner notice={s.rawNotice} /> : null}

      {/* ── Body ── */}
      <View style={styles.body}>
        {!s.center ? (
          <View style={styles.center}>
            {s.locationStatus === 'checking' ? (
              <><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.muted}>Finding farms near you…</Text></>
            ) : s.locationStatus === 'ask' ? (
              <View style={styles.welcome}>
                <Text style={styles.welcomeTitle} accessibilityRole="header">Find farms near you</Text>
                <Text style={styles.welcomeBody}>
                  📍 We use your location <Text style={styles.bold}>only to find nearby farms</Text>. It's rounded to about
                  half a mile and <Text style={styles.bold}>never saved</Text>.
                </Text>
                <Pressable style={styles.primaryBtn} onPress={() => void s.locateMe()} accessibilityRole="button">
                  <Text style={styles.primaryBtnText}>Use my location</Text>
                </Pressable>
                <Pressable style={styles.textBtn} onPress={() => router.push('/location')} accessibilityRole="button">
                  <Text style={styles.textBtnText}>Enter a city or ZIP instead</Text>
                </Pressable>
                <Pressable style={styles.textBtn} onPress={() => router.push('/privacy')} accessibilityRole="link">
                  <Text style={styles.privacyLink}>How NeighborFarm handles your data</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.muted}>Tell us where to look for farms.</Text>
                <Pressable style={styles.primaryBtn} onPress={() => router.push('/location')} accessibilityRole="button">
                  <Text style={styles.primaryBtnText}>Enter a city or ZIP</Text>
                </Pressable>
              </>
            )}
          </View>
        ) : view === 'map' ? (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={regionFor(s.center.lat, s.center.lng, s.radius)}
            showsUserLocation={s.center.isCurrentLocation}
            accessibilityLabel="Map of farms"
          >
            {!s.center.isCurrentLocation ? (
              <Marker coordinate={{ latitude: s.center.lat, longitude: s.center.lng }} pinColor={colors.info} title={s.center.label} />
            ) : null}
            {s.results.map((f) => {
              const type = farmTypeInfo(f.farm_type);
              const foods = displayProducts(f, s.products).slice(0, 3);
              return (
                <Marker
                  key={f.id}
                  coordinate={{ latitude: f.lat, longitude: f.lng }}
                  pinColor={type.pin}
                  opacity={f.location_approx ? 0.45 : 1}
                  onCalloutPress={() => openFarm(f.id)}
                >
                  <Callout tooltip={false}>
                    <View style={styles.callout}>
                      <Text style={styles.calloutName}>{f.name}</Text>
                      <Text style={styles.calloutMeta}>
                        {type.emoji} {type.label} · {f.distance_miles.toFixed(1)} mi{f.location_approx ? ' · approx.' : ''}
                      </Text>
                      {foods.length ? <Text style={styles.calloutMeta}>{foods.map(tagWithEmoji).join('  ')}</Text> : null}
                      <Text style={styles.calloutLink}>View farm ›</Text>
                    </View>
                  </Callout>
                </Marker>
              );
            })}
          </MapView>
        ) : (
          <FlatList
            data={s.results}
            keyExtractor={(f) => f.id}
            renderItem={({ item }) => (
              <FarmRow farm={item} selected={s.products} showCity={!s.center?.isCurrentLocation || nearestMode} onPress={() => openFarm(item.id)} />
            )}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            ListHeaderComponent={s.results.length ? <Text style={styles.listHeader}>{summary}</Text> : undefined}
            contentContainerStyle={{ paddingBottom: space.xl }}
          />
        )}

        {s.center && s.loading ? (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Finding farms…</Text>
          </View>
        ) : null}

        {/* pointerEvents="box-none": the card takes taps, the rest of the layer lets them through to the map. */}
        {s.error ? (
          <View style={styles.overlay} pointerEvents="box-none">
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{s.error}</Text>
              <Pressable style={styles.primaryBtn} onPress={s.retry} accessibilityRole="button">
                <Text style={styles.primaryBtnText}>Retry</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {showEmpty && !nearestMode ? (
          <View style={styles.overlay} pointerEvents="box-none">
            <EmptyState
              radius={s.radius}
              hasFilters={hasFilters}
              onExpand={s.expandRadius}
              onClearFilters={s.clearProducts}
              onChangePlace={() => router.push('/location')}
            />
          </View>
        ) : null}

        {view === 'map' && s.center && !showEmpty && !s.error ? (
          <Pressable style={styles.summary} onPress={() => setView('list')} accessibilityRole="button"
            accessibilityLabel={`${summary}. Show list`}>
            <Text style={styles.summaryText}>{summary}</Text>
            <Text style={styles.summaryLink}>List ›</Text>
          </Pressable>
        ) : null}
      </View>

      {s.rawNotice?.kind === 'banned' ? (
        <RawMilkBanNotice notice={s.rawNotice} onSearch={s.searchNearestLegal} onDismiss={s.dismissRawNotice} />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space.lg, paddingBottom: space.sm, gap: space.sm, backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.border },
  brandRow: { paddingTop: space.sm, flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  brand: { fontSize: 24, fontWeight: '800', color: colors.primary, letterSpacing: -0.3 },
  tagline: { fontSize: 14, color: colors.textMuted },
  privacyLink: { fontSize: 14, color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' },
  welcome: { width: '100%', maxWidth: 420, gap: space.md, alignItems: 'stretch' },
  welcomeTitle: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  welcomeBody: { fontSize: 16, lineHeight: 23, color: colors.text, textAlign: 'center' },
  textBtn: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  textBtnText: { fontSize: 16, color: colors.primary, fontWeight: '600' },
  near: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  nearText: { fontSize: 17, color: colors.text },
  bold: { fontWeight: '700' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  radiusRow: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  pill: {
    minHeight: MIN_TOUCH - 4, minWidth: MIN_TOUCH, paddingHorizontal: space.md, borderRadius: r.pill,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 15, color: colors.text, fontWeight: '600' },
  pillTextActive: { color: colors.primaryText },
  modeBar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.warnSoft, paddingHorizontal: space.lg, paddingVertical: space.sm },
  modeText: { flex: 1, color: colors.warn, fontWeight: '600', fontSize: 15 },
  modeBtn: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  modeBtnText: { color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  muted: { color: colors.textMuted, fontSize: 16, textAlign: 'center' },
  primaryBtn: { minHeight: MIN_TOUCH, paddingHorizontal: space.xl, borderRadius: r.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: colors.primaryText, fontWeight: '700', fontSize: 16 },
  callout: { maxWidth: 240, gap: 2, padding: 2 },
  calloutName: { fontWeight: '700', fontSize: 15, color: colors.text },
  calloutMeta: { fontSize: 13, color: colors.textMuted },
  calloutLink: { fontSize: 14, color: colors.primary, fontWeight: '700', marginTop: 4 },
  sep: { height: 1, backgroundColor: colors.border },
  listHeader: { padding: space.lg, paddingBottom: space.sm, color: colors.textMuted, fontWeight: '600' },
  loading: {
    position: 'absolute', top: space.md, alignSelf: 'center', flexDirection: 'row', gap: space.sm, alignItems: 'center',
    backgroundColor: colors.surface, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: r.pill,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, elevation: 3,
  },
  loadingText: { color: colors.text, fontWeight: '600' },
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, justifyContent: "center" },
  errorCard: { margin: space.lg, padding: space.lg, gap: space.md, borderRadius: r.md, backgroundColor: colors.surface, alignItems: 'center', elevation: 4 },
  errorText: { color: colors.danger, fontSize: 16, textAlign: 'center' },
  summary: {
    position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl, minHeight: MIN_TOUCH + 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg,
    borderRadius: r.md, backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, elevation: 5,
  },
  summaryText: { fontSize: 16, fontWeight: '700', color: colors.text, flexShrink: 1 },
  summaryLink: { fontSize: 16, fontWeight: '700', color: colors.primary },
});
