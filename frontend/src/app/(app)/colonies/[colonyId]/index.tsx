import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { BigButton, ListRow, Loading, Muted, Screen, SectionTitle } from '@/components/ui';
import { type HistoryRow, useColony, useColonyHistory } from '@/features/colonies/colonies';
import { format, formatDay, type Locale, useI18n } from '@/i18n';
import type { Strings } from '@/i18n/en';
import { parseDbDate } from '@/lib/ids';
import { colors, font, touch } from '@/theme/tokens';

/** Hive profile + history. History survives moves: each entry keeps its own apiary. */
export default function ColonyScreen() {
  const { t, locale } = useI18n();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);
  const { data: history } = useColonyHistory(colonyId);

  if (isLoading) return <Loading label={t.common.loading} />;
  if (!colony) return <Muted>{t.common.error}</Muted>;

  const facts = [
    colony.number !== null ? `#${colony.number}` : null,
    t.colonies.modes[colony.mode] ?? colony.mode,
    t.colonies.statuses[colony.status] ?? colony.status,
    colony.queen_year !== null ? `${t.colonies.queenYear}: ${colony.queen_year}` : null,
  ].filter(Boolean);

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: colony.label,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.common.edit}
              onPress={() =>
                router.push({ pathname: '/colonies/[colonyId]/edit', params: { colonyId } })
              }
              style={styles.headerButton}
            >
              <Text style={styles.headerText}>{t.common.edit}</Text>
            </Pressable>
          ),
        }}
      />
      <Muted>{facts.join(' · ')}</Muted>
<<<<<<< Updated upstream
      <Muted>
        {colony.apiary_name
          ? format(t.colonies.currentlyAt, { apiary: colony.apiary_name })
          : t.colonies.notPlaced}
      </Muted>
      {colony.notes ? <Muted>{colony.notes}</Muted> : null}
=======
      {colony.apiary_id && colony.apiary_name ? (
        <>
          <Muted>{t.map.hiveIsAt}</Muted>
          <ListRow
            title={`📍 ${colony.apiary_name}`}
            subtitle={format(t.colonies.currentlyAt, { apiary: colony.apiary_name })}
            onPress={() =>
              router.push({
                pathname: '/apiaries/[apiaryId]',
                params: { apiaryId: colony.apiary_id ?? '' },
              })
            }
          />
        </>
      ) : (
        <Muted>{t.colonies.notPlaced}</Muted>
      )}
>>>>>>> Stashed changes

      <BigButton
        label={t.voice.talk}
        onPress={() =>
          router.push({
            pathname: '/voice',
            params: { colonyId, ...(colony.apiary_id ? { apiaryId: colony.apiary_id } : {}) },
          })
        }
      />
      <BigButton
        variant="secondary"
        label={t.colonies.move}
        onPress={() => router.push({ pathname: '/colonies/[colonyId]/move', params: { colonyId } })}
      />

      <SectionTitle>{t.colonies.history}</SectionTitle>
      {history.length === 0 ? (
        <Muted>{t.colonies.historyEmpty}</Muted>
      ) : (
        history.map((h) => <HistoryItem key={`${h.kind}:${h.id}`} row={h} t={t} locale={locale} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerButton: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  headerText: { fontSize: font.body, fontWeight: '700', color: colors.text },
});

function HistoryItem({ row, t, locale }: { row: HistoryRow; t: Strings; locale: Locale }) {
  const day = (value: string | null) => formatDay(parseDbDate(value), locale, t.common.today);
  if (row.kind === 'placement') {
    const when = row.ended_at
      ? format(t.history.placedRange, { from: day(row.at), to: day(row.ended_at) })
      : format(t.history.placedSince, { from: day(row.at) });
    return (
      <ListRow title={format(t.history.placedAt, { apiary: row.apiary_name ?? '—' })} subtitle={when} />
    );
  }
  const title =
    row.kind === 'treatment' ? t.history.treatment : row.kind === 'harvest' ? t.history.harvest : t.history.note;
  const subtitle = [day(row.at), row.apiary_name, row.detail].filter(Boolean).join(' · ');
  return <ListRow title={title} subtitle={subtitle} />;
}
