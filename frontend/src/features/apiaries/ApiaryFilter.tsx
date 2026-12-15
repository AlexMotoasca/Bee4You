import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';
import { colors, font, radius, space, touch } from '@/theme/tokens';

import { useApiaries } from './apiaries';
import { useApiaryColors } from './colors';

/**
 * Colour legend that doubles as a filter: "All" + one chip per apiary in its colour.
 * `value` null = all apiaries.
 */
export function ApiaryFilter({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const { t } = useI18n();
  const { data: apiaries } = useApiaries();
  const colorOf = useApiaryColors();
  if (apiaries.length < 2) return null;

  const chip = (id: string | null, label: string, color?: string) => {
    const selected = value === id;
    return (
      <Pressable
        key={id ?? 'all'}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => {
          feedback.select();
          onChange(id);
        }}
        style={[styles.chip, selected && { borderColor: color ?? colors.text, backgroundColor: colors.surface }]}
      >
        {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
        <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {chip(null, t.hive.allApiaries)}
      {apiaries.map((a) => chip(a.id, a.name, colorOf[a.id]))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm, paddingVertical: 2 },
  chip: {
    minHeight: touch.min - 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  text: { fontSize: font.small, fontWeight: '600', color: colors.textMuted, maxWidth: 160 },
  textSelected: { color: colors.text, fontWeight: '800' },
});
