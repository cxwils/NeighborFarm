import { Pressable, StyleSheet, Text } from 'react-native';
import { MIN_TOUCH, colors, radius, space } from '@/lib/theme';

interface Props {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress?: () => void;
  info?: boolean;            // show ⓘ (raw milk chips)
  accessibilityHint?: string;
}

export function Chip({ label, emoji, selected = false, onPress, info, accessibilityHint }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${label} filter${selected ? ', selected' : ''}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}
    >
      {/* Checkmark so selection isn't shown by color alone (PRD §6.3). */}
      <Text style={[styles.text, selected && styles.selectedText]}>
        {selected ? '✓ ' : ''}{emoji ? `${emoji} ` : ''}{label}{info ? ' ⓘ' : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: MIN_TOUCH, paddingHorizontal: space.lg, justifyContent: 'center',
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontSize: 15, color: colors.text, fontWeight: '500' },
  selectedText: { color: colors.primaryText },
});
