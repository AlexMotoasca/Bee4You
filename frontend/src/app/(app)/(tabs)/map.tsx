import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SyncBadge } from '@/components/SyncBadge';
import { BigButton, ListRow, Muted, Screen, SectionTitle } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { format, useI18n } from '@/i18n';
import { env } from '@/lib/env';
import { colors, radius, space } from '@/theme/tokens';

/**
 * Map screen skeleton ready for MapLibre (@maplibre/maplibre-react-native) once
 * EXPO_PUBLIC_MAP_STYLE_URL is configured. Always works offline with pinned apiaries.
 */
export default function MapScreen() {
  const { t } = useI18n();
  const { data: apiaries } = useApiaries();
  const pinned = apiaries.filter((a) => a.lat !== null && a.lng !== null);

  return (
    <Screen>
      <SyncBadge onPress={() => router.push('/settings')} />

      <View style={styles.mapCanvas}>
        <Muted>{env.mapStyleUrl ? format(t.map.pinnedCount, { n: pinned.length }) : t.map.unconfigured}</Muted>
      </View>

      <SectionTitle>{format(t.map.pinnedCount, { n: pinned.length })}</SectionTitle>
      {pinned.length === 0 ? (
        <Muted>{t.map.noPinned}</Muted>
      ) : (
        pinned.map((a) => (
          <ListRow
            key={a.id}
            title={a.name}
            subtitle={`${a.lat!.toFixed(4)}, ${a.lng!.toFixed(4)}`}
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
  mapCanvas: {
    minHeight: 220,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
