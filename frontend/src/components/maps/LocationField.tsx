import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/ui';
import type { GeoPoint } from '@/features/apiaries/apiaries';
import { format, useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';
import { colors, font, radius, space, touch } from '@/theme/tokens';

import { LocationPicker } from './LocationPicker';

/**
 * Location inside a scrolling form. The map never sits in the scroll view (pinch-zoom and
 * drag would fight the scrolling); tapping the card opens the picker full screen.
 */
export function LocationField({
  value,
  onChange,
  others = [],
}: {
  value: GeoPoint | null;
  onChange: (point: GeoPoint | null) => void;
  others?: GeoPoint[];
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<GeoPoint | null>(value);

  function show() {
    feedback.press();
    setDraft(value);
    setOpen(true);
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={show}
        style={({ pressed }) => [styles.card, value && styles.cardSet, pressed && styles.pressed]}
      >
        <Text style={styles.icon}>📍</Text>
        <View style={styles.body}>
          <Text style={styles.title}>{value ? t.map.changeLocation : t.map.setLocation}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {value ? format(t.map.pickedAt, { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) }) : t.map.tapToPick}
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.modal} edges={['top', 'bottom']}>
          <View style={styles.head}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.common.cancel}
              onPress={() => setOpen(false)}
              style={styles.close}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
            <Text style={styles.headTitle}>{t.map.location}</Text>
          </View>
          <View style={styles.pickerArea}>
            <LocationPicker value={draft} onChange={setDraft} others={others} fill />
          </View>
          <View style={styles.footer}>
            <BigButton
              label={t.common.save}
              disabled={!draft}
              onPress={() => {
                onChange(draft);
                setOpen(false);
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touch.min + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  cardSet: { borderStyle: 'solid', borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.85 },
  icon: { fontSize: 28 },
  body: { flex: 1, gap: 2 },
  title: { fontSize: font.body, fontWeight: '800', color: colors.text },
  sub: { fontSize: font.xs, color: colors.textMuted },
  chevron: { fontSize: 28, color: colors.textMuted },
  modal: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm },
  close: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: font.large, fontWeight: '800', color: colors.text },
  headTitle: { fontSize: font.large, fontWeight: '800', color: colors.text },
  pickerArea: { flex: 1, paddingHorizontal: space.md },
  footer: { padding: space.md },
});
