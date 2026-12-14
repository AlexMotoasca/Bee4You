import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSyncSummary } from '@/features/sync/sync';
import { format, useI18n } from '@/i18n';
import { colors, font, radius, space } from '@/theme/tokens';

/** Always-visible sync state: saved on the phone is not the same as uploaded. */
export function SyncBadge({ onPress }: { onPress?: () => void }) {
  const { t } = useI18n();
  const { state, pendingCount, rejectedCount } = useSyncSummary();

  let text: string;
  let color: string = colors.success;
  let bg: string = colors.successSoft;

  if (rejectedCount > 0) {
    text = format(t.sync.attention, { n: rejectedCount });
    color = colors.danger;
    bg = colors.dangerSoft;
  } else if (state === 'synced') {
    text = t.sync.synced;
  } else if (state === 'pending') {
    text = format(t.sync.pending, { n: pendingCount });
    color = colors.warning;
    bg = colors.warningSoft;
  } else if (state === 'offline') {
    text = pendingCount > 0 ? `${format(t.sync.pending, { n: pendingCount })} · offline` : t.sync.offline;
    color = colors.warning;
    bg = colors.warningSoft;
  } else if (state === 'connecting') {
    text = t.sync.connecting;
    color = colors.textMuted;
    bg = colors.surfaceMuted;
  } else {
    text = t.sync.neverSynced;
    color = colors.textMuted;
    bg = colors.surfaceMuted;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      onPress={onPress}
      style={({ pressed }) => [styles.badge, { backgroundColor: bg }, pressed && { opacity: 0.8 }]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  text: { fontSize: font.xs, fontWeight: '700' },
});
