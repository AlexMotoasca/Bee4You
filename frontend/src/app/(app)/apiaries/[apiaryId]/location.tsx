import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { LocationPicker } from '@/components/maps/LocationPicker';
import { BigButton, ErrorText, Loading, Screen } from '@/components/ui';
import {
  type GeoPoint,
  pointOf,
  setApiaryLocation,
  useApiaries,
  useApiary,
} from '@/features/apiaries/apiaries';
import { useI18n } from '@/i18n';

/** Set or move an apiary's pin. Its hives are wherever the apiary is. */
export default function ApiaryLocationScreen() {
  const { t } = useI18n();
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  const { apiary, isLoading } = useApiary(apiaryId);
  const { data: all } = useApiaries();
  const [picked, setPicked] = useState<GeoPoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isLoading || !apiary) return <Loading label={t.common.loading} />;

  const current = picked ?? pointOf(apiary);
  const others = all.filter((a) => a.id !== apiary.id).flatMap((a) => pointOf(a) ?? []);

  async function save() {
    if (!current) return setError(t.map.pickFirst);
    setBusy(true);
    try {
      await setApiaryLocation(apiaryId, current);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  return (
    <Screen scroll={false}>
      <Stack.Screen options={{ title: `${t.map.location} · ${apiary.name}` }} />
      <LocationPicker value={current} onChange={setPicked} others={others} fill />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <BigButton label={t.common.save} onPress={save} busy={busy} disabled={!picked} />
    </Screen>
  );
}
