import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Choice, ErrorText, Field, ListRow, Loading, Muted, Screen, SectionTitle } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { useUserId } from '@/features/auth/AuthProvider';
import { moveColony, useColony } from '@/features/colonies/colonies';
import { format, useI18n } from '@/i18n';

type DatePreset = 'today' | 'yesterday' | 'custom';

function resolveMoveDate(preset: DatePreset, customDate: string): string | null {
  if (preset === 'today') return new Date().toISOString();
  if (preset === 'yesterday') {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString();
  }
  const trimmed = customDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/** Move a hive to another apiary with a chosen date. The old site stays in its history. */
export default function MoveColonyScreen() {
  const { t } = useI18n();
  const userId = useUserId();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);
  const { data: apiaries } = useApiaries();
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading || !colony) return <Loading label={t.common.loading} />;

  const targets = apiaries.filter((a) => a.id !== colony.apiary_id);

  async function moveTo(apiaryId: string) {
    if (busy) return;
    setError(null);
    const movedAt = resolveMoveDate(datePreset, customDate);
    if (!movedAt) {
      setError(t.move.dateInvalid);
      return;
    }
    setBusy(true);
    try {
      await moveColony(userId, colonyId, apiaryId, movedAt);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: format(t.move.title, { hive: colony.label }) }} />
      {colony.apiary_name ? (
        <Muted>{format(t.colonies.currentlyAt, { apiary: colony.apiary_name })}</Muted>
      ) : null}

      <Choice<DatePreset>
        label={t.move.dateLabel}
        value={datePreset}
        onChange={setDatePreset}
        options={[
          { value: 'today', label: t.move.dateToday },
          { value: 'yesterday', label: t.move.dateYesterday },
          { value: 'custom', label: t.move.dateCustom },
        ]}
      />
      {datePreset === 'custom' ? (
        <Field
          label={t.move.dateCustom}
          placeholder="2026-12-10"
          value={customDate}
          onChangeText={setCustomDate}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
      ) : null}

      <SectionTitle>{t.move.pick}</SectionTitle>
      {targets.length === 0 ? (
        <Muted>{t.move.noOther}</Muted>
      ) : (
        targets.map((a) => <ListRow key={a.id} title={a.name} onPress={() => moveTo(a.id)} />)
      )}
      {error ? <ErrorText>{error}</ErrorText> : null}
    </Screen>
  );
}
