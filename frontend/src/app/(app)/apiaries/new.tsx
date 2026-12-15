import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { LocationPicker } from '@/components/maps/LocationPicker';
import { BigButton, Choice, ErrorText, Field, Screen, SectionTitle } from '@/components/ui';
import {
  APIARY_KINDS,
  type ApiaryKind,
  createApiary,
  type GeoPoint,
  pointOf,
  useApiaries,
} from '@/features/apiaries/apiaries';
import { useUserId } from '@/features/auth/AuthProvider';
import { useI18n } from '@/i18n';

function pointFromParams(lat?: string, lng?: string): GeoPoint | null {
  const la = Number(lat);
  const ln = Number(lng);
  return lat && lng && Number.isFinite(la) && Number.isFinite(ln) ? { lat: la, lng: ln } : null;
}

export default function NewApiaryScreen() {
  const { t } = useI18n();
  const userId = useUserId();
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const { data: existing } = useApiaries();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ApiaryKind>('permanent');
  const [notes, setNotes] = useState('');
  // Prefilled when created by long-pressing the map.
  const [location, setLocation] = useState<GeoPoint | null>(() =>
    pointFromParams(params.lat, params.lng),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    if (!name.trim()) {
      setError(t.apiaries.nameRequired);
      return;
    }
    setBusy(true);
    try {
      const id = await createApiary(userId, { name, kind, notes: notes || null, location });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({ pathname: '/apiaries/[apiaryId]', params: { apiaryId: id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t.apiaries.newTitle }} />
      <Field
        label={t.apiaries.name}
        placeholder={t.apiaries.namePlaceholder}
        value={name}
        onChangeText={setName}
        maxLength={120}
        error={error && !name.trim() ? error : null}
      />
      <Choice
        label={t.apiaries.kind}
        value={kind}
        onChange={setKind}
        options={APIARY_KINDS.map((k) => ({ value: k, label: t.apiaries.kinds[k] }))}
      />
      <SectionTitle>{`${t.map.location} (${t.common.optional})`}</SectionTitle>
      <LocationPicker
        value={location}
        onChange={setLocation}
        others={existing.flatMap((a) => pointOf(a) ?? [])}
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
    </Screen>
  );
}
