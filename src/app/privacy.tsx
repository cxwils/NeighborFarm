import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { forgetDevice } from '@/lib/api';
import { getDeviceId, resetDeviceId } from '@/lib/device';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';

const PRIVACY_EMAIL = 'gatorchristian@gmail.com';
const FULL_POLICY_URL = 'https://github.com/cxwils/NeighborFarm/blob/main/PRIVACY.md';
const EFFECTIVE = 'December 2, 2026';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: '📍 Your location',
    body: 'Used only to find farms near you and to show your state’s raw milk rules. It’s rounded to about half a mile (~1 km) on your phone before it’s used, and never saved. Location is optional: you can type a city or ZIP instead.',
  },
  {
    title: '🔍 Cities and ZIP codes you type',
    body: 'Sent to OpenStreetMap to find the place on the map. We don’t save them.',
  },
  {
    title: '✅ “Did you visit?” answers',
    body: 'Saved with a random device ID (not your name or phone number), the farm, your answer and the date. Used to count real farm visits. Deleted automatically after 12 months, or right away with the button below.',
  },
  {
    title: '🚫 What we don’t collect',
    body: 'No accounts, names, emails, contacts, payment info, advertising IDs, search history, ads or tracking. We never sell or share your information.',
  },
  {
    title: '🧩 Services we use',
    body: 'Supabase (our database host) receives your rounded location with each search and keeps short-lived technical logs. OpenStreetMap receives the places you type. Apple/Google draw the map and look up your state. Directions and farm websites open in other apps. Each has its own privacy policy.',
  },
];

export default function PrivacyScreen() {
  const [state, setState] = useState<'idle' | 'confirm' | 'busy' | 'done' | 'error'>('idle');
  const [removed, setRemoved] = useState(0);

  async function reset() {
    setState('busy');
    try {
      const n = await forgetDevice(await getDeviceId());
      await resetDeviceId();
      setRemoved(n);
      setState('done');
    } catch {
      setState('error');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title} accessibilityRole="header">Your privacy</Text>
      <Text style={styles.lead}>
        NeighborFarm collects as little as possible: no accounts, no ads, no tracking.
      </Text>

      {SECTIONS.map((s) => (
        <View key={s.title} style={styles.card}>
          <Text style={styles.cardTitle} accessibilityRole="header">{s.title}</Text>
          <Text style={styles.body}>{s.body}</Text>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">🧹 Reset my visit data</Text>
        <Text style={styles.body}>
          Deletes all of your “Did you visit?” answers from our database and gives this phone a new random ID.
        </Text>
        {state === 'idle' || state === 'error' ? (
          <Pressable style={styles.secondary} onPress={() => setState('confirm')} accessibilityRole="button">
            <Text style={styles.secondaryText}>Reset my visit data</Text>
          </Pressable>
        ) : null}
        {state === 'confirm' ? (
          <View style={styles.row}>
            <Pressable style={[styles.danger, styles.flex]} onPress={reset} accessibilityRole="button" accessibilityLabel="Yes, delete my visit answers">
              <Text style={styles.dangerText}>Yes, delete</Text>
            </Pressable>
            <Pressable style={[styles.secondary, styles.flex]} onPress={() => setState('idle')} accessibilityRole="button">
              <Text style={styles.secondaryText}>Cancel</Text>
            </Pressable>
          </View>
        ) : null}
        {state === 'busy' ? <ActivityIndicator color={colors.primary} /> : null}
        {state === 'done' ? (
          <Text style={styles.success} accessibilityLiveRegion="polite">
            ✓ Done. {removed === 1 ? '1 answer was' : `${removed} answers were`} deleted, and this phone has a new ID.
          </Text>
        ) : null}
        {state === 'error' ? <Text style={styles.error}>Couldn’t reach the server. Check your connection and try again.</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">✉️ Questions or concerns?</Text>
        <Pressable onPress={() => Linking.openURL(`mailto:${PRIVACY_EMAIL}?subject=NeighborFarm%20privacy`)} accessibilityRole="link" style={styles.link}>
          <Text style={styles.linkText}>{PRIVACY_EMAIL}</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => Linking.openURL(FULL_POLICY_URL)} accessibilityRole="link" style={styles.link}>
        <Text style={styles.linkText}>Read the full privacy policy ›</Text>
      </Pressable>
      <Text style={styles.small}>Effective {EFFECTIVE}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xl, gap: space.md, backgroundColor: colors.bg },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  lead: { fontSize: 16, color: colors.text, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  secondary: {
    minHeight: MIN_TOUCH, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg, backgroundColor: colors.surface,
  },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  danger: { minHeight: MIN_TOUCH, borderRadius: radius.sm, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  success: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 15 },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  linkText: { color: colors.primary, fontSize: 16, fontWeight: '600', textDecorationLine: 'underline' },
  small: { fontSize: 13, color: colors.textMuted },
});
