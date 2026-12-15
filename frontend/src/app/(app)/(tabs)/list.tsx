import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SyncBadge } from '@/components/SyncBadge';
import { BigButton, Field, ListRow, Loading, Muted, Screen } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSyncSummary } from '@/features/sync/sync';
import { format, useI18n } from '@/i18n';
import { space } from '@/theme/tokens';

/** Home: searchable apiary list. Works fully offline (FrontendArchitect.md §6). */
export default function ApiaryListScreen() {
  const { t } = useI18n();
  const { data: apiaries, isLoading } = useApiaries();
  const { devOfflineMode } = useAuth();
  const { hasSynced } = useSyncSummary();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apiaries;
    return apiaries.filter(
      (a) => a.name.toLowerCase().includes(q) || (a.notes && a.notes.toLowerCase().includes(q)),
    );
  }, [apiaries, query]);

  return (
    <Screen>
      <SyncBadge onPress={() => router.push('/settings')} />

      {apiaries.length > 0 ? (
        <Field
          label={t.apiaries.title}
          placeholder={t.apiaries.searchPlaceholder}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
        />
      ) : null}

      {isLoading || (!devOfflineMode && !hasSynced && apiaries.length === 0) ? (
        <View style={styles.loadingBox}>
          <Loading label={t.apiaries.downloading} />
        </View>
      ) : apiaries.length === 0 ? (
        <Muted>{t.apiaries.empty}</Muted>
      ) : filtered.length === 0 ? (
        <Muted>{t.apiaries.noSearchResults}</Muted>
      ) : (
        filtered.map((a) => (
          <ListRow
            key={a.id}
            title={a.name}
            subtitle={t.apiaries.kinds[a.kind] ?? a.kind}
            right={
              a.colony_count === 1 ? t.apiaries.hivesOne : format(t.apiaries.hives, { n: a.colony_count })
            }
            onPress={() => router.push({ pathname: '/apiaries/[apiaryId]', params: { apiaryId: a.id } })}
          />
        ))
      )}

      <BigButton label={`+ ${t.apiaries.add}`} onPress={() => router.push('/apiaries/new')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingBox: { minHeight: 160, gap: space.md },
});
