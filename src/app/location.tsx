import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { geocodePlace } from '@/lib/location';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';
import { useSearch } from '@/state/search';

/** PRD S5: city or ZIP when location is denied, or to search somewhere else (e.g. a trip). */
export default function LocationScreen() {
  const s = useSearch();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function search() {
    const q = text.trim();
    if (!q) return;
    setBusy(true);
    setError(null);
    try {
      const c = await geocodePlace(q);
      if (!c) { setError("We couldn't find that place. Try a ZIP code or 'City, ST'."); return; }
      s.setCenter(c);
      close();
    } catch {
      setError("Couldn't look up that place. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function useMyLocation() {
    setBusy(true);
    setError(null);
    const ok = await s.locateMe();
    setBusy(false);
    if (ok) close();
    else setError('Location is turned off for NeighborFarm. You can turn it on in Settings, or enter a city or ZIP.');
  }

  return (
    <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.label} nativeID="placeLabel">City or ZIP code</Text>
      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={(t) => setText(t.slice(0, 100))}
          placeholder="e.g. 90012 or Los Angeles, CA"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={search}
          accessibilityLabelledBy="placeLabel"
          maxLength={100}
        />
        <Pressable onPress={search} style={[styles.go, (!text.trim() || busy) && { opacity: 0.5 }]} disabled={!text.trim() || busy}
          accessibilityRole="button" accessibilityLabel="Search this place">
          {busy ? <ActivityIndicator color={colors.primaryText} /> : <Text style={styles.goText}>🔍</Text>}
        </Pressable>
      </View>
      {error ? <Text style={styles.error} accessibilityLiveRegion="assertive">{error}</Text> : null}
      <Text style={styles.note}>The place you type is sent to OpenStreetMap to find it on the map. NeighborFarm doesn't save it.</Text>
      {s.canAskAgain ? (
        <Pressable onPress={useMyLocation} style={styles.secondary} accessibilityRole="button" disabled={busy}>
          <Text style={styles.secondaryText}>📍 Use my current location</Text>
        </Pressable>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: space.xl, gap: space.md, backgroundColor: colors.surface },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', gap: space.sm },
  input: {
    flex: 1, minHeight: MIN_TOUCH + 4, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: space.md, fontSize: 17, color: colors.text, backgroundColor: colors.bg,
  },
  go: { width: MIN_TOUCH + 4, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  goText: { fontSize: 20 },
  error: { color: colors.danger, fontSize: 15 },
  note: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  secondary: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
});
