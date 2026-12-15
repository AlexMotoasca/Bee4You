import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BigButton, Choice, ErrorText, Field, Loading, Muted, Screen } from '@/components/ui';
import { useUserId } from '@/features/auth/AuthProvider';
import { useColony } from '@/features/colonies/colonies';
import { addHarvest, HARVEST_UNITS, parseAmount, type Unit } from '@/features/records/records';
import { format, useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';

/** Quick harvest entry for one hive: quantity + unit, save. */
export default function HarvestScreen() {
  const { t } = useI18n();
  const userId = useUserId();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);
  const [quantityText, setQuantityText] = useState('');
  const [unit, setUnit] = useState<Unit>('kg');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isLoading || !colony) return <Loading label={t.common.loading} />;
  const apiaryId = colony.apiary_id;

  async function save() {
    setError(null);
    if (!apiaryId) return setError(t.hive.needsPlacement);
    const quantity = parseAmount(quantityText);
    if (!quantity) return setError(t.records.amountInvalid);
    setBusy(true);
    try {
      await addHarvest(userId, { colonyId, apiaryId, quantity, unit });
      feedback.success();
      router.back();
    } catch (e) {
      feedback.error();
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t.records.harvestTitle }} />
      <Muted>{format(t.records.forHive, { hive: colony.label })}</Muted>

      <Field
        label={t.records.quantity}
        placeholder="12"
        value={quantityText}
        onChangeText={setQuantityText}
        keyboardType="decimal-pad"
        autoFocus
      />
      <Choice
        label={t.records.unit}
        value={unit}
        onChange={setUnit}
        options={HARVEST_UNITS.map((u) => ({ value: u, label: t.records.units[u] }))}
      />

      {error ? <ErrorText>{error}</ErrorText> : null}
      <BigButton label={t.common.save} onPress={save} busy={busy} />
      <BigButton
        variant="secondary"
        label={`${t.records.orSpeak} 🎤`}
        onPress={() =>
          router.replace({ pathname: '/voice', params: { colonyId, ...(apiaryId ? { apiaryId } : {}) } })
        }
      />
    </Screen>
  );
}
