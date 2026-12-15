import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

/**
 * Brand mark: an amber honeycomb cell with a bee. Pure React Native (text glyphs, no SVG
 * library) so it needs no native rebuild and renders the same everywhere.
 */
export function BrandMark({ size = 64 }: { size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size }]} accessibilityElementsHidden>
      <Text style={[styles.cell, { fontSize: size * 1.05, lineHeight: size * 1.1, color: colors.primary }]}>⬢</Text>
      <Text style={[styles.cell, { fontSize: size * 1.05, lineHeight: size * 1.1, color: '#92400E', opacity: 0.35 }]}>
        ⬡
      </Text>
      <Text style={{ fontSize: size * 0.42 }}>🐝</Text>
    </View>
  );
}

/** Mark + "Bee4You" wordmark (the 4 in honey colour). */
export function Logo({ size = 48, tagline }: { size?: number; tagline?: string }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Bee4You">
      <BrandMark size={size} />
      <View>
        <Text style={[styles.word, { fontSize: size * 0.58 }]}>
          Bee<Text style={styles.four}>4</Text>You
        </Text>
        {tagline ? <Text style={styles.tagline}>{tagline}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center' },
  cell: { position: 'absolute', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  word: { fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  four: { color: colors.primaryPressed },
  tagline: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
});
