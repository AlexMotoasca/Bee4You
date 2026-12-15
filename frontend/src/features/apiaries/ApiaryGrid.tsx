import { HiveIcon } from '@/components/brand/HiveIcon';
import { Tile, TileGrid } from '@/components/tiles';
import { ago } from '@/features/colonies/when';
import { format, useI18n } from '@/i18n';

import type { ApiaryRow } from './apiaries';
import { useApiaryColors } from './colors';

/**
 * Apiaries as square widgets, 2 columns: the same hive icon for all, tinted with the apiary's
 * colour (the same colour marks its hives everywhere), hives count, last visit.
 */
export function ApiaryGrid({
  apiaries,
  onOpen,
  onAdd,
}: {
  apiaries: ApiaryRow[];
  onOpen: (apiaryId: string) => void;
  onAdd?: () => void;
}) {
  const { t } = useI18n();
  const colorOf = useApiaryColors();
  return (
    <TileGrid>
      {apiaries.map((a) => {
        const hives = a.colony_count === 1 ? t.apiaries.hivesOne : format(t.apiaries.hives, { n: a.colony_count });
        const last = ago(a.last_activity, t);
        return (
          <Tile
            key={a.id}
            icon={<HiveIcon size={38} color={colorOf[a.id]} />}
            stripe={colorOf[a.id]}
            title={a.name}
            lines={[hives, last ? format(t.hive.lastActivity, { when: last }) : t.hive.noActivity]}
            badge={a.lat === null || a.lng === null ? '📍?' : null}
            tone={a.colony_count > 0 ? 'honey' : 'plain'}
            onPress={() => onOpen(a.id)}
          />
        );
      })}
      {onAdd ? <Tile key="add" icon="➕" title={t.apiaries.add} tone="grey" onPress={onAdd} /> : null}
    </TileGrid>
  );
}
