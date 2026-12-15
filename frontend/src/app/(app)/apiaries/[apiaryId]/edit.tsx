import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { BigButton, Choice, ErrorText, Field, Loading, Muted, Screen } from '@/components/ui';
import {
  APIARY_KINDS,
  type ApiaryKind,
  type ApiaryRow,
  deleteApiary,
  parseCoordinate,
  updateApiary,
  useApiary,
} from '@/features/apiaries/apiaries';
import { format, useI18n } from '@/i18n';

export default function EditApiaryScreen() {
  const { t } = useI18n();
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  const { apiary, isLoading } = useApiary(apiaryId);

  if (isLoading) return <Loading label={t.common.loading} />;
  if (!apiary) return <Muted>{t.common.error}</Muted>;

  return <EditApiaryForm apiary={apiary} />;
}

function EditApiaryForm({ apiary }: { apiary: ApiaryRow }) {
  const { t } = useI18n();
  const [name, setName] = useState(apiary.name);
  const [kind, setKind] = useState<ApiaryKind>(apiary.kind);
  const [latText, setLatText] = useState(apiary.lat !== null ? String(apiary.lat) : '');
  const [lngText, setLngText] = useState(apiary.lng !== null ? String(apiary.lng) : '');
  const [notes, setNotes] = useState(apiary.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    if (!name.trim()) return setError(t.apiaries.nameRequired);

    const lat = parseCoordinate(latText, -90, 90);
    const lng = parseCoordinate(lngText, -180, 180);
    if (lat === undefined || lng === undefined || (lat === null) !== (lng === null)) {
      return setError(t.apiaries.coordsInvalid);
    }

    setBusy(true);
    try {
      await updateApiary(apiary.id, {
        name,
        kind,
        notes: notes || null,
        location: lat !== null && lng !== null ? { lat, lng } : null,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(t.common.delete, format(t.apiaries.deleteConfirm, { name: apiary.name }), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await deleteApiary(apiary.id);
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.replace('/');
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
      <Stack.Screen options={{ title: t.apiaries.editTitle }} />
      <Field
        label={t.apiaries.name}
        placeholder={t.apiaries.namePlaceholder}
        value={name}
        onChangeText={setName}
        maxLength={120}
      />
      <Choice
        label={t.apiaries.kind}
        value={kind}
        onChange={setKind}
        options={APIARY_KINDS.map((k) => ({ value: k, label: t.apiaries.kinds[k] }))}
      />
      <Field
        label={`${t.apiaries.lat} (${t.common.optional})`}
        placeholder="45.9432"
        value={latText}
        onChangeText={setLatText}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label={`${t.apiaries.lng} (${t.common.optional})`}
        placeholder="24.9668"
        value={lngText}
        onChangeText={setLngText}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label={`${t.apiaries.notes} (${t.common.optional})`}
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
