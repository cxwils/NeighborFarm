import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Chip } from '@/components/Chip';
import { RAW_DISCLAIMER } from '@/components/RawMilkNotice';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';
import { FILTERS, type Product } from '@/lib/types';
import { useSearch } from '@/state/search';

/** PRD S3: chips apply on "Done"; multiple = farms selling ALL of them. */
export default function Filters() {
  const s = useSearch();
  const [draft, setDraft] = useState<Product[]>(s.products);
  const toggle = (p: Product) => setDraft((d) => (d.includes(p) ? d.filter((x) => x !== p) : [...d, p]));
  const apply = (products: Product[]) => { s.setProducts(products); router.back(); };
  const hasRaw = draft.includes('raw_milk') || draft.includes('raw_dairy');

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">Filter by food</Text>
        <Pressable onPress={() => apply(draft)} style={styles.done} accessibilityRole="button" accessibilityLabel="Done, apply filters">
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>
        {draft.length > 1 ? 'Showing farms that sell all of these.' : 'Pick one or more foods.'}
      </Text>
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip
            key={f.id}
            label={f.label}
            emoji={f.emoji}
            selected={draft.includes(f.id)}
            onPress={() => toggle(f.id)}
            info={f.id === 'raw_milk' || f.id === 'raw_dairy'}
            accessibilityHint={f.id === 'raw_milk' || f.id === 'raw_dairy' ? RAW_DISCLAIMER : undefined}
          />
        ))}
      </View>
      {hasRaw ? <Text style={styles.disclaimer}>ⓘ {RAW_DISCLAIMER}</Text> : null}
      <Pressable onPress={() => setDraft([])} style={styles.clear} accessibilityRole="button" disabled={!draft.length}>
        <Text style={[styles.clearText, !draft.length && { color: colors.textMuted }]}>Clear filters</Text>
      </Pressable>
      <Pressable onPress={() => apply(draft)} style={styles.applyBtn} accessibilityRole="button">
        <Text style={styles.applyText}>Show farms</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xl, gap: space.md, backgroundColor: colors.surface, flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  done: { minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, alignItems: 'flex-end', justifyContent: 'center' },
  doneText: { fontSize: 17, fontWeight: '700', color: colors.primary },
  hint: { fontSize: 15, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  disclaimer: { fontSize: 14, color: colors.info, backgroundColor: colors.infoSoft, padding: space.md, borderRadius: radius.sm },
  clear: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  clearText: { fontSize: 16, color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' },
  applyBtn: { minHeight: MIN_TOUCH + 4, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: colors.primaryText, fontSize: 17, fontWeight: '700' },
});
