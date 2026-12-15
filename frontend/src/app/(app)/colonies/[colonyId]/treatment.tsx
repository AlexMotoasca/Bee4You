import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { BigButton, Choice, ErrorText, Field, Loading, Muted, Screen } from '@/components/ui';
import { useUserId } from '@/features/auth/AuthProvider';
import { useColony } from '@/features/colonies/colonies';
import {
  addTreatment,
  DEFAULT_PRODUCTS,
  parseAmount,
  TREATMENT_UNITS,
  type Unit,
  useLastUnitFor,
  useRecentProducts,
} from '@/features/records/records';
import { format, useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';

/** Quick treatment entry for one hive: tap a product, type the amount, save. */
export default function TreatmentScreen() {
  const { t } = useI18n();
  const userId = useUserId();
  const { colonyId } = useLocalSearchParams<{ colonyId: string }>();
  const { colony, isLoading } = useColony(colonyId);
  const recent = useRecentProducts();
  const [product, setProduct] = useState('');
  const [amountText, setAmountText] = useState('');
  const [pickedUnit, setPickedUnit] = useState<Unit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const last = useLastUnitFor(product);

  if (isLoading || !colony) return <Loading label={t.common.loading} />;
  const apiaryId = colony.apiary_id;

  // Same product as last time: suggest its unit and amount.
  const unit: Unit = pickedUnit ?? last?.unit ?? 'ml';
  const products = [...new Set([...recent, ...DEFAULT_PRODUCTS])].slice(0, 6);

  async function save() {
    setError(null);
    if (!apiaryId) return setError(t.hive.needsPlacement);
    if (!product.trim()) return setError(t.records.productRequired);
    const amount = parseAmount(amountText || (last?.amount ?? ''));
    if (!amount) return setError(t.records.amountInvalid);
    setBusy(true);
    try {
      await addTreatment(userId, { colonyId, apiaryId, product, amount, unit });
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
      <Stack.Screen options={{ title: t.records.treatmentTitle }} />
      <Muted>{format(t.records.forHive, { hive: colony.label })}</Muted>

      <Choice
        label={t.records.product}
        value={product}
        onChange={setProduct}
        options={products.map((p) => ({ value: p, label: p }))}
      />
      <Field
        label=""
        placeholder={t.records.productPlaceholder}
        value={product}
        onChangeText={setProduct}
        maxLength={120}
      />
      <Field
        label={t.records.amount}
        placeholder={last?.amount ?? '5'}
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="decimal-pad"
      />
      <Choice
        label={t.records.unit}
        value={unit}
        onChange={setPickedUnit}
        options={TREATMENT_UNITS.map((u) => ({ value: u, label: t.records.units[u] }))}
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
