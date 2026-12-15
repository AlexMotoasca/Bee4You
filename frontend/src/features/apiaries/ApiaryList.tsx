import { ScrollView, StyleSheet } from 'react-native';

import { Muted } from '@/components/ui';
import { useI18n } from '@/i18n';
import { space } from '@/theme/tokens';

import type { ApiaryRow } from './apiaries';
import { ApiaryGrid } from './ApiaryGrid';

/** The apiaries in the swipe-in panel over the map, as square widgets. Works fully offline. */
export function ApiaryList({
  apiaries,
  onOpen,
  onAdd,
}: {
  apiaries: ApiaryRow[];
  onOpen: (apiaryId: string) => void;
  onAdd: () => void;
}) {
  const { t } = useI18n();
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {apiaries.length === 0 ? <Muted>{t.apiaries.empty}</Muted> : null}
      <ApiaryGrid apiaries={apiaries} onOpen={onOpen} onAdd={onAdd} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { padding: space.lg, gap: space.md } });
