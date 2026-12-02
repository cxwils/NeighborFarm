import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space } from '@/lib/theme';
import { farmTypeInfo, productEmoji, productLabel, type Farm, type Product } from '@/lib/types';

/** Tags to show: filtered foods first; hide "Milk" when "Raw Milk" is shown (PRD S4). */
export function displayProducts(farm: Farm, selected: Product[] = []): Product[] {
  const tags = farm.products.filter((p) => !(p === 'milk' && farm.products.includes('raw_milk')));
  return [...tags.filter((t) => selected.includes(t)), ...tags.filter((t) => !selected.includes(t))];
}
export const displayTags = (farm: Farm, selected: Product[] = []) => displayProducts(farm, selected).map(productLabel);
export const tagWithEmoji = (p: Product) => `${productEmoji(p)} ${productLabel(p)}`;

interface Props { farm: Farm; selected: Product[]; showCity: boolean; onPress: () => void }

export function FarmRow({ farm, selected, showCity, onPress }: Props) {
  const products = displayProducts(farm, selected).slice(0, 4);
  const type = farmTypeInfo(farm.farm_type);
  const miles = farm.distance_miles.toFixed(1);
  const place = showCity ? [farm.city, farm.state].filter(Boolean).join(', ') : '';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${farm.name}, ${type.label}, ${miles} miles away${products.length ? `, sells ${products.map(productLabel).join(', ')}` : ''}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.primarySoft }]}
    >
      <View style={[styles.badge, { backgroundColor: type.pin }]}>
        <Text style={styles.badgeEmoji}>{type.emoji}</Text>
      </View>
      <View style={styles.main}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={2}>{farm.name}</Text>
          <Text style={styles.dist}>{miles} mi</Text>
        </View>
        <Text style={styles.type}>
          {type.label}{place ? ` · ${place}` : ''}{farm.location_approx ? ' · approximate area' : ''}
        </Text>
        {products.length ? (
          <View style={styles.tags}>
            {products.map((p) => (
              <View key={p} style={[styles.tag, selected.includes(p) && styles.tagOn]}>
                <Text style={[styles.tagText, selected.includes(p) && styles.tagTextOn]}>{tagWithEmoji(p)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg, backgroundColor: colors.surface },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badgeEmoji: { fontSize: 22 },
  main: { flex: 1, gap: 3 },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  name: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
  dist: { fontSize: 15, color: colors.textMuted, fontVariant: ['tabular-nums'], fontWeight: '600' },
  type: { fontSize: 14, color: colors.textMuted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: colors.border },
  tagOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  tagText: { fontSize: 13, color: colors.text },
  tagTextOn: { color: colors.primary, fontWeight: '700' },
});
