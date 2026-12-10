import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { BigButton, Choice, ErrorText, Field, Loading, Muted, Screen } from '@/components/ui';
import {
  COLONY_MODES,
  COLONY_STATUSES,
  type ColonyMode,
  type ColonyRow,
  type ColonyStatus,
  deleteColony,
  parseHiveNumber,
  parseQueenYear,
  updateColony,
  useColony,
} from '@/features/colonies/colonies';
import { format, useI18n } from '@/i18n';

export default function EditColonyScreen() {
  const { t } = useI18n();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);

  if (isLoading) return <Loading label={t.common.loading} />;
  if (!colony) return <Muted>{t.common.error}</Muted>;

  return <EditColonyForm colony={colony} />;
}

function EditColonyForm({ colony }: { colony: ColonyRow }) {
  const { t } = useI18n();
  const [label, setLabel] = useState(colony.label);
  const [numberText, setNumberText] = useState(colony.number !== null ? String(colony.number) : '');
  const [mode, setMode] = useState<ColonyMode>(colony.mode);
  const [status, setStatus] = useState<ColonyStatus>(colony.status);
  const [queenYearText, setQueenYearText] = useState(
    colony.queen_year !== null ? String(colony.queen_year) : '',
  );
  const [notes, setNotes] = useState(colony.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    if (!label.trim()) return setError(t.colonies.labelRequired);
    const number = parseHiveNumber(numberText);
    if (number === undefined) return setError(t.colonies.numberInvalid);
    const queenYear = parseQueenYear(queenYearText);
    if (queenYear === undefined) return setError(t.colonies.queenYearInvalid);

    setBusy(true);
    try {
      await updateColony(colony.id, {
        label,
        number,
        mode,
        status,
        queenYear,
        notes: notes || null,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(t.common.delete, format(t.colonies.deleteConfirm, { hive: colony.label }), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await deleteColony(colony.id);
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              if (colony.apiary_id) {
                router.replace({ pathname: '/apiaries/[apiaryId]', params: { apiaryId: colony.apiary_id } });
              } else {
                router.replace('/');
              }
            } catch (e) {
              setError(e instanceof Error ? e.message : t.common.error);
              setBusy(false);
            }
          })();
        },
      },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t.colonies.editTitle }} />
      <Field
        label={t.colonies.label}
        placeholder={t.colonies.labelPlaceholder}
        value={label}
        onChangeText={setLabel}
        maxLength={60}
      />
      <Field
        label={`${t.colonies.number} (${t.common.optional})`}
        help={t.colonies.numberHelp}
        value={numberText}
        onChangeText={setNumberText}
        keyboardType="number-pad"
        maxLength={6}
      />
      <Choice
        label={t.colonies.mode}
        value={mode}
        onChange={setMode}
        options={COLONY_MODES.map((m) => ({ value: m, label: t.colonies.modes[m] }))}
      />
      <Choice
        label={t.colonies.status}
        value={status}
        onChange={setStatus}
        options={COLONY_STATUSES.map((s) => ({ value: s, label: t.colonies.statuses[s] }))}
      />
      <Field
        label={`${t.colonies.queenYear} (${t.common.optional})`}
        placeholder="2026"
        value={queenYearText}
        onChangeText={setQueenYearText}
        keyboardType="number-pad"
        maxLength={4}
      />
      <Field
        label={`${t.colonies.notes} (${t.common.optional})`}
        value={notes}
        onChangeText={setNotes}
        maxLength={2000}
        multiline
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <BigButton label={t.common.save} onPress={save} busy={busy} />
      <BigButton variant="danger" label={t.common.delete} onPress={confirmDelete} disabled={busy} />
    </Screen>
  );
}
