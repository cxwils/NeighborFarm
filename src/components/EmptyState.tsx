import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_RADIUS } from '@/lib/api';
import { MIN_TOUCH, colors, radius as r, space } from '@/lib/theme';
import { RADIUS_STEPS } from '@/state/search';

interface Props {
  radius: number;
  hasFilters: boolean;
  onExpand: (by: number) => void;
  onClearFilters: () => void;
  onChangePlace: () => void;
}

/** PRD §4.1 "Empty State": add miles to the current radius, up to 250. */
export function EmptyState({ radius, hasFilters, onExpand, onClearFilters, onChangePlace }: Props) {
  const atMax = radius >= MAX_RADIUS;
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <Text style={styles.title}>No farms within {radius} mi{hasFilters ? ' with your filters' : ''}.</Text>
      {atMax ? (
        <>
          <Text style={styles.body}>Try removing a filter or searching another city or ZIP.</Text>
          <Pressable style={styles.secondary} onPress={onChangePlace} accessibilityRole="button">
            <Text style={styles.secondaryText}>Search another place</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.body}>Search farther:</Text>
          <View style={styles.steps}>
            {RADIUS_STEPS.map((by) => (
              <Pressable
                key={by}
                onPress={() => onExpand(by)}
                accessibilityRole="button"
                accessibilityLabel={`Search ${by} more miles, to ${Math.min(radius + by, MAX_RADIUS)} miles`}
                style={({ pressed }) => [styles.step, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.stepText}>+{by}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {hasFilters ? (
        <Pressable style={styles.secondary} onPress={onClearFilters} accessibilityRole="button">
          <Text style={styles.secondaryText}>Clear filters</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: space.lg, padding: space.lg, borderRadius: r.md, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, gap: space.sm,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  title: { fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  body: { fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  steps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  step: {
    minWidth: 56, minHeight: MIN_TOUCH, borderRadius: r.pill, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md,
  },
  stepText: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
  secondary: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '600', textDecorationLine: 'underline' },
});
