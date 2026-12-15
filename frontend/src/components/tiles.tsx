import { Children, type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import { feedback } from '@/lib/feedback';
import { colors, font, radius, shadow, space } from '@/theme/tokens';

/**
 * Square widgets in N columns (default 2). Measures its own width, so it works full-screen
 * and inside the narrow side panel alike.
 */
export function TileGrid({ children, columns = 2, gap = space.md }: { children: ReactNode; columns?: number; gap?: number }) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? Math.floor((width - gap * (columns - 1)) / columns) : 0;
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View onLayout={onLayout} style={[styles.grid, { gap }]}>
      {size > 0
        ? Children.toArray(children).map((child, i) => (
            <View key={i} style={{ width: size, height: size }}>
              {child}
            </View>
          ))
        : null}
    </View>
  );
}

export type Tone = 'honey' | 'green' | 'red' | 'grey' | 'plain';

const TONES: Record<Tone, { bg: string; border: string; accent: string }> = {
  honey: { bg: '#FFF4D6', border: '#F5C451', accent: colors.primaryPressed },
  green: { bg: '#E9F8EE', border: '#86D3A0', accent: colors.success },
  red: { bg: '#FDECEC', border: '#F3A5A5', accent: colors.danger },
  grey: { bg: colors.surfaceMuted, border: colors.border, accent: colors.textMuted },
  plain: { bg: colors.surface, border: colors.border, accent: colors.text },
};

/** One square widget: big icon, title, a line or two of detail, optional corner badge. */
export function Tile({
  icon,
  title,
  lines = [],
  badge,
  tone = 'plain',
  stripe,
  onPress,
  onLongPress,
  accessibilityLabel,
}: {
  /** An emoji, or any element (e.g. a drawn HiveIcon). */
  icon: ReactNode;
  title: string;
  lines?: (string | null | undefined)[];
  badge?: string | null;
  tone?: Tone;
  /** Colour strip on the left edge: which apiary this belongs to. */
  stripe?: string | null;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
}) {
  const t = TONES[tone];
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, ...lines].filter(Boolean).join(', ')}
      disabled={!onPress && !onLongPress}
      onPress={
        onPress
          ? () => {
              feedback.press();
              onPress();
            }
          : undefined
      }
      onLongPress={
        onLongPress
          ? () => {
              feedback.heavy();
              onLongPress();
            }
          : undefined
      }
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: t.bg, borderColor: t.border },
        pressed && styles.pressed,
      ]}
    >
      {stripe ? <View style={[styles.stripe, { backgroundColor: stripe }]} /> : null}
      {/* faint honeycomb in the corner */}
      <Text style={[styles.watermark, { color: t.border }]}>⬢</Text>
      <View style={styles.top}>
        {typeof icon === 'string' ? <Text style={styles.icon}>{icon}</Text> : icon}
        {badge ? (
          <View style={[styles.badge, { backgroundColor: t.accent }]}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.bottom}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {lines.filter(Boolean).map((line, i) => (
          <Text key={i} style={[styles.line, i === 0 && { color: t.accent, fontWeight: '700' }]} numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}

/** Small rounded label, e.g. "👑 acum 3 zile". */
export function Pill({ text, tone = 'grey' }: { text: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Text style={[styles.pillText, { color: t.accent }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    padding: space.md,
    justifyContent: 'space-between',
    overflow: 'hidden',
    ...shadow,
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 8 },
  watermark: { position: 'absolute', right: -18, bottom: -30, fontSize: 120, opacity: 0.35 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  icon: { fontSize: 34 },
  badge: { borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2, maxWidth: '65%' },
  badgeText: { color: '#FFFFFF', fontSize: font.xs, fontWeight: '800' },
  bottom: { gap: 2 },
  title: { fontSize: font.body + 1, fontWeight: '800', color: colors.text },
  line: { fontSize: font.xs, color: colors.textMuted },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
  pillText: { fontSize: font.small, fontWeight: '700' },
});
