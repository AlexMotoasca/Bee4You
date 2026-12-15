import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, space } from '@/theme/tokens';

/** Pin drawn on the map: bee + apiary name (+ hive count), readable in sunlight. */
export function ApiaryPin({ label, count }: { label?: string; count?: number }) {
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {label ? (
        <View style={styles.bubble}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
            {count !== undefined ? ` · ${count}` : ''}
          </Text>
        </View>
      ) : null}
      <View style={styles.dot}>
        <Text style={styles.bee}>🐝</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  bubble: {
    maxWidth: 180,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    marginBottom: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { fontSize: font.small, fontWeight: '700', color: colors.text },
  dot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  bee: { fontSize: 20 },
});
