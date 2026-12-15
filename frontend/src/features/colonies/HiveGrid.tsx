import { router } from 'expo-router';

import { HiveIcon } from '@/components/brand/HiveIcon';
import { type Tone, Tile, TileGrid } from '@/components/tiles';
import { useApiaryColors } from '@/features/apiaries/colors';
import { format, useI18n } from '@/i18n';

import type { ColonyListRow, ColonyStatus } from './colonies';
import { ago, harvestState } from './when';

/** Kept simple: active hives are honey, dead / sold / merged are grey. */
export function hiveTone(status: ColonyStatus): Tone {
  return status === 'active' ? 'honey' : 'grey';
}

type Row = ColonyListRow & { apiary_id?: string | null };

/**
 * Hives as square widgets, 2 columns. The hive icon and the left strip take the colour of
 * the apiary the hive stands in; a small mark says "harvested today" (✅) or, in season,
 * "ready to harvest?" (🍯). `apiaryNames` adds the apiary name (all-hives tab).
 */
export function HiveGrid({
  colonies,
  onAdd,
  apiaryNames,
  apiaryId,
}: {
  colonies: Row[];
  onAdd?: () => void;
  apiaryNames?: Record<string, string | null>;
  /** When all hives are in one apiary (apiary page). */
  apiaryId?: string;
}) {
  const { t } = useI18n();
  const colorOf = useApiaryColors();
  return (
    <TileGrid>
      {colonies.map((c) => {
        const last = ago(c.last_activity, t);
        const status = c.status === 'active' ? null : t.colonies.statuses[c.status];
        const harvest = harvestState(c.harvest_at, c.status);
        const site = apiaryId ?? c.apiary_id ?? null;
        const color = site ? colorOf[site] : undefined;
        return (
          <Tile
            key={c.id}
            icon={
              <HiveIcon
                size={36}
                color={c.status === 'active' ? color : '#D6D3CE'}
                mark={harvest === 'today' ? '✅' : harvest === 'due' ? '🍯' : null}
              />
            }
            title={c.label}
            badge={c.number !== null ? `#${c.number}` : null}
            tone={hiveTone(c.status)}
            stripe={color}
            lines={[
              status ??
                (harvest === 'today'
                  ? t.hive.harvestedToday
                  : harvest === 'due'
                    ? t.hive.harvestDue
                    : last
                      ? format(t.hive.lastActivity, { when: last })
                      : t.hive.noActivity),
              apiaryNames?.[c.id],
            ]}
            onPress={() => router.push({ pathname: '/colonies/[colonyId]', params: { colonyId: c.id } })}
          />
        );
      })}
      {onAdd ? <Tile key="add" icon="➕" title={t.colonies.add} tone="grey" onPress={onAdd} /> : null}
    </TileGrid>
  );
}
