import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BigButton, ErrorText, ListRow, Loading, Muted, Screen, SectionTitle } from '@/components/ui';
import { useUserId } from '@/features/auth/AuthProvider';
import {
  addQuickNote,
  type HistoryRow,
  type QuickNote,
  TEMPERAMENTS,
  useColony,
  useColonyHistory,
  useColonyStats,
} from '@/features/colonies/colonies';
import { hiveTone } from '@/features/colonies/HiveGrid';
import { HiveHero } from '@/features/colonies/HiveHero';
import { ago } from '@/features/colonies/when';
import { format, formatDay, type Locale, useI18n } from '@/i18n';
import type { Strings } from '@/i18n/en';
import { feedback } from '@/lib/feedback';
import { parseDbDate } from '@/lib/ids';
import { colors, font, radius, space, touch } from '@/theme/tokens';

const TEMPER_ICONS = { calm: '😌', nervous: '😬', aggressive: '😠' } as const;

/** Hive profile: drawn header, one-tap inspection, "last time" widgets, history. */
export default function ColonyScreen() {
  const { t, locale } = useI18n();
  const userId = useUserId();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);
  const stats = useColonyStats(colonyId);
  const { data: history } = useColonyHistory(colonyId);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (isLoading) return <Loading label={t.common.loading} />;
  if (!colony) return <Muted>{t.common.error}</Muted>;

  const apiaryId = colony.apiary_id;
  const tone = hiveTone(colony.status);

  async function quick(key: string, note: Omit<QuickNote, 'colonyId' | 'apiaryId'>) {
    setProblem(null);
    if (!apiaryId) {
      feedback.warning();
      setProblem(t.hive.needsPlacement);
      return;
    }
    try {
      await addQuickNote(userId, { colonyId, apiaryId, ...note });
      feedback.success();
      setSavedKey(key);
      setTimeout(() => setSavedKey((k) => (k === key ? null : k)), 1800);
    } catch (e) {
      feedback.error();
      setProblem(e instanceof Error ? e.message : t.common.error);
    }
  }

  const done = (key: string, label: string) => (savedKey === key ? `✓ ${t.hive.saved}` : label);

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: colony.label,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.common.edit}
              onPress={() => {
                feedback.select();
                router.push({ pathname: '/colonies/[colonyId]/edit', params: { colonyId } });
              }}
              style={styles.headerButton}
            >
              <Text style={styles.headerText}>{t.common.edit}</Text>
            </Pressable>
          ),
        }}
      />

      <HiveHero colony={colony} tone={tone} />

      <SectionTitle>{t.hive.quick}</SectionTitle>
      <View style={styles.quickRow}>
        <QuickButton
          icon="💊"
          label={t.records.treatment}
          onPress={() => router.push({ pathname: '/colonies/[colonyId]/treatment', params: { colonyId } })}
        />
        <QuickButton
          icon="🍯"
          label={t.records.harvest}
          onPress={() => router.push({ pathname: '/colonies/[colonyId]/harvest', params: { colonyId } })}
        />
      </View>
      <View style={styles.quickRow}>
        <QuickButton
          icon="👑"
          label={done('queen', t.hive.queenSeenToday)}
          onPress={() => quick('queen', { queenSeen: true })}
        />
        <QuickButton
          icon="❔"
          label={done('noqueen', t.hive.queenNotSeen)}
          onPress={() => quick('noqueen', { queenSeen: false })}
        />
      </View>
      <Text style={styles.subLabel}>{t.hive.temperament}</Text>
      <View style={styles.quickRow}>
        {TEMPERAMENTS.map((temper) => (
          <QuickButton
            key={temper}
            icon={TEMPER_ICONS[temper]}
            label={done(temper, t.hive.temperaments[temper])}
            small
            onPress={() => quick(temper, { temperament: temper })}
          />
        ))}
      </View>
      {problem ? <ErrorText>{problem}</ErrorText> : null}

      <BigButton
        label={t.voice.talk}
        onPress={() =>
          router.push({ pathname: '/voice', params: { colonyId, ...(apiaryId ? { apiaryId } : {}) } })
        }
      />

      <View style={styles.summary}>
        <Fact
          icon="👑"
          label={t.hive.queen}
          value={ago(stats?.queen_seen_at ?? null, t) ?? t.hive.nothingYet}
        />
        <Fact
          icon="💊"
          label={t.hive.treatment}
          value={[ago(stats?.treatment_at ?? null, t), stats?.treatment_product].filter(Boolean).join(' · ') || t.hive.nothingYet}
        />
        <Fact
          icon="🍯"
          label={t.hive.harvest}
          value={[ago(stats?.harvest_at ?? null, t), stats?.harvest_amount].filter(Boolean).join(' · ') || t.hive.nothingYet}
        />
        <Fact
          icon="🐝"
          label={t.hive.mood}
          value={stats?.temperament ? t.hive.temperaments[stats.temperament] : t.hive.nothingYet}
          last
        />
      </View>

      {apiaryId && colony.apiary_name ? (
        <ListRow
          title={`📍 ${colony.apiary_name}`}
          subtitle={t.map.hiveIsAt}
          onPress={() => router.push({ pathname: '/apiaries/[apiaryId]', params: { apiaryId } })}
        />
      ) : (
        <Muted>{t.colonies.notPlaced}</Muted>
      )}
      {colony.notes ? <Muted>{colony.notes}</Muted> : null}
      <BigButton
        variant="secondary"
        label={`🚚 ${t.colonies.move}`}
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

/** One line of the "last time" summary. */
function Fact({ icon, label, value, last }: { icon: string; label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.fact, !last && styles.factDivider]}>
      <Text style={styles.factLabel}>{`${icon}  ${label}`}</Text>
      <Text style={styles.factValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** Big one-tap inspection button (glove-sized). */
function QuickButton({
  icon,
  label,
  onPress,
  small,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        feedback.press();
        onPress();
      }}
      style={({ pressed }) => [
        styles.quick,
        small && styles.quickSmall,
        pressed && styles.quickPressed,
      ]}
    >
      <Text style={small ? styles.quickIconSmall : styles.quickIcon}>{icon}</Text>
      <Text style={[styles.quickText, small && styles.quickTextSmall]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerButton: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  headerText: { fontSize: font.body, fontWeight: '700', color: colors.text },
  quickRow: { flexDirection: 'row', gap: space.sm },
  summary: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
  },
  fact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, gap: space.md },
  factDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  factLabel: { fontSize: font.small, color: colors.textMuted, fontWeight: '600' },
  factValue: { fontSize: font.small, color: colors.text, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  subLabel: { fontSize: font.small, fontWeight: '700', color: colors.textMuted, marginTop: space.xs },
  quick: {
    flex: 1,
    minHeight: 84,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.sm,
    gap: 2,
  },
  quickSmall: { minHeight: touch.min + 8 },
  quickPressed: { transform: [{ scale: 0.96 }], opacity: 0.9 },
  quickIcon: { fontSize: 30 },
  quickIconSmall: { fontSize: 22 },
  quickText: { fontSize: font.small, fontWeight: '800', color: colors.text, textAlign: 'center' },
  quickTextSmall: { fontSize: font.xs },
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
