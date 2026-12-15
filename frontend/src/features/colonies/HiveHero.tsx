import { StyleSheet, Text, View } from 'react-native';

import { Pill, type Tone } from '@/components/tiles';
import { useI18n } from '@/i18n';
import { colors, font, radius, shadow, space } from '@/theme/tokens';

import type { ColonyRow } from './colonies';

/** A little drawn hive (roof, boxes, entrance) with the hive number on it. */
function HiveDrawing({ number, tone }: { number: number | null; tone: Tone }) {
  const body = tone === 'grey' ? '#D6D3CE' : '#FBBF24';
  return (
    <View style={styles.drawing} accessibilityElementsHidden>
      <View style={styles.roof} />
      <View style={[styles.box, { backgroundColor: body }]}>
        <Text style={styles.boxNumber}>{number !== null ? number : '🐝'}</Text>
      </View>
      <View style={[styles.box, styles.boxLower, { backgroundColor: body }]}>
        <View style={styles.entrance} />
      </View>
      <View style={styles.stand} />
    </View>
  );
}

/** Hive page header: drawing + name + mode / status / queen year pills. */
export function HiveHero({ colony, tone }: { colony: ColonyRow; tone: Tone }) {
  const { t } = useI18n();
  return (
    <View style={styles.card}>
      <HiveDrawing number={colony.number} tone={tone} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {colony.label}
        </Text>
        <View style={styles.pills}>
          <Pill text={t.colonies.statuses[colony.status] ?? colony.status} tone={colony.status === 'active' ? 'green' : 'grey'} />
          <Pill text={t.colonies.modes[colony.mode] ?? colony.mode} />
        </View>
        {colony.queen_year !== null ? (
          <Text style={styles.queenText}>{`${t.colonies.queenYear}: ${colony.queen_year}`}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.lg,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    ...shadow,
  },
  drawing: { width: 92, alignItems: 'center' },
  roof: {
    width: 0,
    height: 0,
    borderLeftWidth: 50,
    borderRightWidth: 50,
    borderBottomWidth: 22,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#92400E',
  },
  box: {
    width: 84,
    height: 34,
    borderWidth: 2,
    borderColor: '#92400E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxLower: { borderTopWidth: 0, justifyContent: 'flex-end' },
  boxNumber: { fontSize: font.large, fontWeight: '900', color: '#78350F' },
  entrance: { width: 34, height: 6, backgroundColor: '#451A03', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  stand: { width: 92, height: 6, backgroundColor: '#78716C', borderRadius: 3 },
  info: { flex: 1, gap: space.sm },
  name: { fontSize: font.title, fontWeight: '900', color: colors.text },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  queenText: { fontSize: font.small, color: colors.textMuted, fontWeight: '600' },
});
