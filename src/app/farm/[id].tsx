import { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { displayProducts, tagWithEmoji } from '@/components/FarmRow';
import { farmTypeInfo } from '@/lib/types';
import { RAW_DISCLAIMER } from '@/components/RawMilkNotice';
import { getVisit, recordVisit, type VisitResponse } from '@/lib/api';
import { getDeviceId } from '@/lib/device';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';
import type { Farm } from '@/lib/types';
import { useSearch } from '@/state/search';

const CREDIT: Record<Farm['source'], string> = {
  getrawmilk: 'Raw milk listing: GetRawMilk.com',
  usda: 'Data: USDA Local Food Directories',
  osm: 'Data: © OpenStreetMap contributors',
  manual: 'Added by the NeighborFarm team',
};

function directionsUrl(f: Farm): string {
  const dest = f.address ? [f.address, f.city, f.state, f.zip].filter(Boolean).join(', ') : `${f.lat},${f.lng}`;
  return Platform.OS === 'ios'
    ? `http://maps.apple.com/?daddr=${encodeURIComponent(dest)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

export default function FarmPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { farmById } = useSearch();
  const farm = id ? farmById(id) : undefined;
  const [visit, setVisit] = useState<VisitResponse | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [visitError, setVisitError] = useState<string | null>(null);

  useEffect(() => {
    if (!farm) return;
    let cancelled = false;
    getDeviceId().then((d) => getVisit(farm.id, d)).then((v) => !cancelled && setVisit(v)).catch(() => {});
    return () => { cancelled = true; };
  }, [farm]);

  if (!farm) {
    return (
      <View style={styles.missing}>
        <Text style={styles.body}>This farm isn't loaded anymore.</Text>
        <Pressable onPress={() => router.back()} style={styles.primary} accessibilityRole="button">
          <Text style={styles.primaryText}>Back to farms</Text>
        </Pressable>
      </View>
    );
  }

  const products = displayProducts(farm);
  const type = farmTypeInfo(farm.farm_type);
  const hasRaw = farm.products.includes('raw_milk') || farm.products.includes('raw_dairy');
  const fullAddress = [farm.address, [farm.city, farm.state].filter(Boolean).join(', '), farm.zip].filter(Boolean).join(' · ');
  const listingUrl = farm.website ?? farm.source_url;

  async function answer(response: VisitResponse) {
    setSaving(true);
    setVisitError(null);
    try {
      await recordVisit(farm!.id, await getDeviceId(), response);
      setVisit(response);
      setMenuOpen(false);
    } catch {
      setVisitError("Couldn't save that. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: farm.name }} />
      <ScrollView contentContainerStyle={styles.wrap}>
        {/* Mini map: free, no API key, and gives every farm page a visual (no photos yet). */}
        <View style={styles.mapBox} accessibilityLabel={`Map showing ${farm.name}`}>
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={{ latitude: farm.lat, longitude: farm.lng, latitudeDelta: farm.location_approx ? 0.12 : 0.03, longitudeDelta: farm.location_approx ? 0.12 : 0.03 }}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
            liteMode
            pointerEvents="none"
          >
            <Marker coordinate={{ latitude: farm.lat, longitude: farm.lng }} pinColor={type.pin} opacity={farm.location_approx ? 0.5 : 1} />
          </MapView>
        </View>
        <View style={[styles.typeBadge, { backgroundColor: type.pin }]}>
          <Text style={styles.typeBadgeText}>{type.emoji} {type.label}</Text>
        </View>
        <Text style={styles.name} accessibilityRole="header">{farm.name}</Text>
        <Text style={styles.meta}>{farm.distance_miles.toFixed(1)} mi away{fullAddress ? ` · ${fullAddress}` : ''}</Text>
        {farm.location_approx ? (
          <Text style={styles.approx}>📍 Approximate area — contact the farm for the pickup address.</Text>
        ) : null}

        <View style={styles.tags}>
          {products.length ? products.map((p) => (
            <View key={p} style={styles.tag}><Text style={styles.tagText}>{tagWithEmoji(p)}</Text></View>
          )) : (
            <Text style={styles.mutedItalic}>
              {farm.farm_type === 'csa' ? 'Seasonal farm-share boxes — ask the farm what’s in this season.'
                : 'Products vary by season — check with the farm.'}
            </Text>
          )}
        </View>
        {hasRaw ? <Text style={styles.disclaimer}>ⓘ {RAW_DISCLAIMER}</Text> : null}

        {farm.hours_text ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hours</Text>
            <Text style={styles.body}>{farm.hours_text}</Text>
          </View>
        ) : null}

        {/* Primary actions */}
        {farm.location_approx ? (
          listingUrl ? (
            <Pressable style={styles.primary} onPress={() => Linking.openURL(listingUrl)} accessibilityRole="link">
              <Text style={styles.primaryText}>View listing</Text>
            </Pressable>
          ) : null
        ) : (
          <Pressable style={styles.primary} onPress={() => Linking.openURL(directionsUrl(farm))} accessibilityRole="button"
            accessibilityHint="Opens your maps app">
            <Text style={styles.primaryText}>Get directions</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.secondary, visit === 'visited' && styles.visited]}
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={visit === 'visited' ? 'Visited. Change answer' : 'Did you visit? Answer'}
        >
          <Text style={[styles.secondaryText, visit === 'visited' && styles.visitedText]}>
            {visit === 'visited' ? '✓ Visited' : 'Did you visit?'}
          </Text>
        </Pressable>

        {!farm.location_approx && farm.website ? (
          <Pressable onPress={() => Linking.openURL(farm.website!)} style={styles.link} accessibilityRole="link">
            <Text style={styles.linkText}>Farm website ›</Text>
          </Pressable>
        ) : null}
        {farm.phone ? (
          <Pressable onPress={() => Linking.openURL(`tel:${farm.phone!.replace(/[^\d+]/g, '')}`)} style={styles.link} accessibilityRole="link">
            <Text style={styles.linkText}>Call {farm.phone}</Text>
          </Pressable>
        ) : null}

        {farm.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.body}>{farm.description}</Text>
          </View>
        ) : null}

        <Text style={styles.credit}>
          {CREDIT[farm.source]}{farm.last_checked ? ` · checked ${farm.last_checked}` : ''}
        </Text>
      </ScrollView>

      <Modal transparent animationType="fade" visible={menuOpen} onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)} accessibilityLabel="Close">
          <Pressable style={styles.menu} accessibilityViewIsModal onPress={() => {}}>
            <Text style={styles.menuTitle} accessibilityRole="header">Did you visit {farm.name}?</Text>
            <View style={styles.menuRow}>
              <Pressable style={[styles.primary, styles.flex]} onPress={() => answer('visited')} disabled={saving} accessibilityRole="button">
                <Text style={styles.primaryText}>I visited</Text>
              </Pressable>
              <Pressable style={[styles.secondary, styles.flex]} onPress={() => answer('not_yet')} disabled={saving} accessibilityRole="button">
                <Text style={styles.secondaryText}>Not yet</Text>
              </Pressable>
            </View>
            {visitError ? <Text style={styles.error}>{visitError}</Text> : null}
            <Pressable onPress={() => { setMenuOpen(false); router.push('/privacy'); }} accessibilityRole="link" style={styles.link}>
              <Text style={styles.privacyNote}>
                Anonymous: saved with a random ID, not your name. Kept 12 months. <Text style={styles.linkText}>Privacy</Text>
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xl, gap: space.md, backgroundColor: colors.bg },
  missing: { flex: 1, padding: space.xl, gap: space.md, justifyContent: 'center' },
  mapBox: { height: 170, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.primarySoft },
  typeBadge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs },
  typeBadgeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  name: { fontSize: 26, fontWeight: '800', color: colors.text },
  meta: { fontSize: 16, color: colors.textMuted },
  approx: { fontSize: 15, color: colors.warn, backgroundColor: colors.warnSoft, padding: space.md, borderRadius: radius.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tag: { backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs },
  tagText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  mutedItalic: { color: colors.textMuted, fontStyle: 'italic' },
  disclaimer: { fontSize: 14, color: colors.info, backgroundColor: colors.infoSoft, padding: space.md, borderRadius: radius.sm },
  section: { gap: space.xs },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  primary: { minHeight: MIN_TOUCH + 4, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  primaryText: { color: colors.primaryText, fontSize: 17, fontWeight: '700' },
  secondary: {
    minHeight: MIN_TOUCH + 4, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg, backgroundColor: colors.surface,
  },
  secondaryText: { color: colors.primary, fontSize: 17, fontWeight: '700' },
  visited: { backgroundColor: colors.primarySoft },
  visitedText: { color: colors.primary },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  linkText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  credit: { fontSize: 13, color: colors.textMuted, marginTop: space.md },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  menu: { backgroundColor: colors.surface, padding: space.xl, gap: space.md, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  menuTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  menuRow: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  error: { color: colors.danger, fontSize: 15 },
  privacyNote: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
});
