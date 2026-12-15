import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import { SyncBadge } from '@/components/SyncBadge';
import { Field, Loading, Muted, Screen } from '@/components/ui';
import { ApiaryFilter } from '@/features/apiaries/ApiaryFilter';
import { useAllColonies } from '@/features/colonies/colonies';
import { HiveGrid } from '@/features/colonies/HiveGrid';
import { useI18n } from '@/i18n';

/** All bee families / colonies across all apiaries, searchable offline. */
export default function ColoniesTabScreen() {
  const { t } = useI18n();
  const { data: colonies, isLoading } = useAllColonies();
  const [query, setQuery] = useState('');
  const [apiaryId, setApiaryId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const inApiary = apiaryId ? colonies.filter((c) => c.apiary_id === apiaryId) : colonies;
    if (!q) return inApiary;
    return inApiary.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        (c.number !== null && String(c.number).includes(q)) ||
        (c.apiary_name && c.apiary_name.toLowerCase().includes(q)),
    );
  }, [colonies, query, apiaryId]);

  return (
    <Screen>
      <SyncBadge onPress={() => router.push('/settings')} />

      {colonies.length > 0 ? (
        <Field
          label={t.colonies.title}
          placeholder={t.colonies.searchPlaceholder}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
        />
      ) : null}
      <ApiaryFilter value={apiaryId} onChange={setApiaryId} />

      {isLoading ? (
        <Loading label={t.common.loading} />
      ) : colonies.length === 0 ? (
        <Muted>{t.colonies.allEmpty}</Muted>
      ) : filtered.length === 0 ? (
        <Muted>{t.colonies.noSearchResults}</Muted>
      ) : (
        <HiveGrid
          colonies={filtered}
          apiaryNames={Object.fromEntries(
            filtered.map((c) => [c.id, `📍 ${c.apiary_name ?? t.colonies.notPlaced}`]),
          )}
        />
      )}
    </Screen>
  );
}
