import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import { SyncBadge } from '@/components/SyncBadge';
import { Field, ListRow, Loading, Muted, Screen } from '@/components/ui';
import { useAllColonies } from '@/features/colonies/colonies';
import { useI18n } from '@/i18n';

/** All bee families / colonies across all apiaries, searchable offline. */
export default function ColoniesTabScreen() {
  const { t } = useI18n();
  const { data: colonies, isLoading } = useAllColonies();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return colonies;
    return colonies.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        (c.number !== null && String(c.number).includes(q)) ||
        (c.apiary_name && c.apiary_name.toLowerCase().includes(q)),
    );
  }, [colonies, query]);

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

      {isLoading ? (
        <Loading label={t.common.loading} />
      ) : colonies.length === 0 ? (
        <Muted>{t.colonies.allEmpty}</Muted>
      ) : filtered.length === 0 ? (
        <Muted>{t.colonies.noSearchResults}</Muted>
      ) : (
        filtered.map((c) => {
          const subtitle = [
            c.apiary_name ?? t.colonies.notPlaced,
            c.status === 'active' ? null : t.colonies.statuses[c.status],
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <ListRow
              key={c.id}
              title={c.label}
              subtitle={subtitle}
              right={c.number !== null ? `#${c.number}` : null}
              onPress={() =>
                router.push({ pathname: '/colonies/[colonyId]', params: { colonyId: c.id } })
              }
            />
          );
        })
      )}
    </Screen>
  );
}
