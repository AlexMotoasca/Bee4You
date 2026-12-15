import { ScrollView, StyleSheet } from 'react-native';

import { BigButton, ListRow, Muted } from '@/components/ui';
import { format, useI18n } from '@/i18n';
import { space } from '@/theme/tokens';

import type { ApiaryRow } from './apiaries';

/** The list of apiaries (shown in the swipe-in panel over the map). Works fully offline. */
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
      <BigButton label={`+ ${t.apiaries.add}`} onPress={onAdd} />
      {apiaries.length === 0 ? <Muted>{t.apiaries.empty}</Muted> : null}
      {apiaries.map((a) => (
        <ListRow
          key={a.id}
          title={a.name}
          subtitle={[
            t.apiaries.kinds[a.kind] ?? a.kind,
            a.lat === null || a.lng === null ? `📍 ${t.map.noLocation}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
          right={a.colony_count === 1 ? t.apiaries.hivesOne : format(t.apiaries.hives, { n: a.colony_count })}
          onPress={() => onOpen(a.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { padding: space.lg, gap: space.md } });
