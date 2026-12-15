import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SyncBadge } from '@/components/SyncBadge';
import { Field, Loading, Muted, Screen } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { ApiaryGrid } from '@/features/apiaries/ApiaryGrid';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSyncSummary } from '@/features/sync/sync';
import { useI18n } from '@/i18n';
import { space } from '@/theme/tokens';

/** Apiaries tab: searchable 2-column widgets. Works fully offline (FrontendArchitect.md §6). */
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
        <ApiaryGrid
          apiaries={filtered}
          onOpen={(apiaryId) => router.push({ pathname: '/apiaries/[apiaryId]', params: { apiaryId } })}
          onAdd={() => router.push('/apiaries/new')}
        />
      )}
      {apiaries.length === 0 && !isLoading && (devOfflineMode || hasSynced) ? (
        <ApiaryGrid apiaries={[]} onOpen={() => {}} onAdd={() => router.push('/apiaries/new')} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingBox: { minHeight: 160, gap: space.md },
});
