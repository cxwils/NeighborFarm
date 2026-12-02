import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { stateName } from '@/lib/states';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';
import type { RawNotice } from '@/state/search';

export const RAW_DISCLAIMER = 'Raw milk laws vary by state — check local regulations.';
const productWord = (p: 'raw_milk' | 'raw_dairy') => (p === 'raw_milk' ? 'Raw milk' : 'Raw dairy');

/** Full notice for states that ban sales (PRD §4.1 "Raw Milk Notice — State Ban"). */
export function RawMilkBanNotice({ notice, onSearch, onDismiss }: {
  notice: Extract<RawNotice, { kind: 'banned' }>; onSearch: () => void; onDismiss: () => void;
}) {
  const word = productWord(notice.product);
  const nearest = notice.nearestState ? stateName(notice.nearestState) : null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">⚠ {word} sales are banned in {stateName(notice.state)}.</Text>
          {nearest ? (
            <Text style={styles.body}>
              The nearest state where it's sold is <Text style={styles.bold}>{nearest}</Text>
              {notice.nearestMiles != null ? ` (closest farm about ${Math.round(notice.nearestMiles)} mi away)` : ''}.
            </Text>
          ) : (
            <Text style={styles.body}>We couldn't find a nearby state with {word.toLowerCase()} farms listed yet.</Text>
          )}
          {nearest ? (
            <Pressable style={styles.primary} onPress={onSearch} accessibilityRole="button">
              <Text style={styles.primaryText}>Search {nearest}</Text>
            </Pressable>
          ) : null}
          <Pressable style={styles.secondary} onPress={onDismiss} accessibilityRole="button">
            <Text style={styles.secondaryText}>Not now</Text>
          </Pressable>
          <Text style={styles.small}>{RAW_DISCLAIMER} Sources: FTCLDF, RealMilk.</Text>
        </View>
      </View>
    </Modal>
  );
}

/** Softer banner for partly-legal states (on-farm only, herd shares, …). */
export function RawMilkRestrictedBanner({ notice }: { notice: Extract<RawNotice, { kind: 'restricted' }> }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Text style={styles.bannerText}>
        ⓘ In {stateName(notice.state)}, {productWord(notice.product).toLowerCase()} is available only through{' '}
        {notice.detail || 'limited channels'}. {RAW_DISCLAIMER}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: space.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.xl, gap: space.md },
  title: { fontSize: 19, fontWeight: '700', color: colors.warn },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  bold: { fontWeight: '700' },
  primary: { minHeight: MIN_TOUCH + 4, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.primaryText, fontSize: 17, fontWeight: '700' },
  secondary: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  small: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  banner: { backgroundColor: colors.infoSoft, paddingHorizontal: space.lg, paddingVertical: space.sm },
  bannerText: { color: colors.info, fontSize: 14, lineHeight: 19 },
});
