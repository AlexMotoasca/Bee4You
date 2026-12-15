<<<<<<< Updated upstream:frontend/src/app/(app)/(tabs)/index.tsx
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
=======
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
>>>>>>> Stashed changes:frontend/src/app/(app)/index.tsx

import { ApiariesMap } from '@/components/maps/ApiariesMap';
import { SidePanel } from '@/components/SidePanel';
import { SyncBadge } from '@/components/SyncBadge';
<<<<<<< Updated upstream:frontend/src/app/(app)/(tabs)/index.tsx
import { BigButton, Field, ListRow, Loading, Muted, Screen } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { useAuth } from '@/features/auth/AuthProvider';
=======
import { Loading } from '@/components/ui';
import { ApiaryList } from '@/features/apiaries/ApiaryList';
import { type GeoPoint, useApiaries } from '@/features/apiaries/apiaries';
>>>>>>> Stashed changes:frontend/src/app/(app)/index.tsx
import { useSyncSummary } from '@/features/sync/sync';
import { usePendingVoiceNotes } from '@/features/voice/pendingNotes';
import { format, useI18n } from '@/i18n';
<<<<<<< Updated upstream:frontend/src/app/(app)/(tabs)/index.tsx
import { space } from '@/theme/tokens';

/** Home: searchable apiary list. Works fully offline (FrontendArchitect.md §6). */
export default function ApiariesScreen() {
=======
import { colors, font, radius, space, touch } from '@/theme/tokens';

/**
 * Home = the map. Swipe left from the right edge (or "☰ Stupine") for the apiary list.
 * The big 🎤 starts a voice entry.
 */
export default function HomeScreen() {
>>>>>>> Stashed changes:frontend/src/app/(app)/index.tsx
  const { t } = useI18n();
  const { data: apiaries, isLoading } = useApiaries();
  const { devOfflineMode } = useAuth();
  const { hasSynced } = useSyncSummary();
<<<<<<< Updated upstream:frontend/src/app/(app)/(tabs)/index.tsx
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
=======
  const { data: pendingNotes } = usePendingVoiceNotes();
  const [panelOpen, setPanelOpen] = useState(false);
  const openPanel = useCallback(() => setPanelOpen(true), []);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  function openApiary(apiaryId: string) {
    setPanelOpen(false);
    router.push({ pathname: '/apiaries/[apiaryId]', params: { apiaryId } });
  }

  function newHere(point: GeoPoint) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(t.map.newHere, `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.map.newHereAction,
        onPress: () =>
          router.push({ pathname: '/apiaries/new', params: { lat: String(point.lat), lng: String(point.lng) } }),
      },
    ]);
  }

  const located = apiaries.filter((a) => a.lat !== null && a.lng !== null).length;
  const firstNote = pendingNotes[0];

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: t.appName,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.settings.title}
              onPress={() => router.push('/settings')}
              style={styles.headerButton}
            >
              <Text style={styles.headerIcon}>⚙</Text>
            </Pressable>
          ),
        }}
      />

      {isLoading ? (
        <Loading label={t.common.loading} />
      ) : (
        // key: re-fit the camera once the first apiaries arrive from sync
        <ApiariesMap
          key={located > 0 ? 'with-pins' : 'empty'}
          apiaries={apiaries}
          onApiaryPress={openApiary}
          onLongPress={newHere}
        />
>>>>>>> Stashed changes:frontend/src/app/(app)/index.tsx
      )}

      <SafeAreaView style={styles.overlay} edges={['bottom']} pointerEvents="box-none">
        <View style={styles.topRow} pointerEvents="box-none">
          <SyncBadge onPress={() => router.push('/settings')} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.apiaries.title}
            onPress={openPanel}
            style={styles.listButton}
          >
            <Text style={styles.listButtonText}>☰ {t.apiaries.title}</Text>
          </Pressable>
        </View>

        {!hasSynced && apiaries.length === 0 ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{t.apiaries.downloading}</Text>
          </View>
        ) : located === 0 ? (
          <Pressable style={styles.banner} onPress={openPanel}>
            <Text style={styles.bannerText}>{apiaries.length === 0 ? t.apiaries.empty : t.map.empty}</Text>
          </Pressable>
        ) : null}

        {firstNote ? (
          <Pressable
            accessibilityRole="button"
            style={[styles.banner, styles.voiceBanner]}
            onPress={() => router.push({ pathname: '/voice', params: { noteId: firstNote.id } })}
          >
            <Text style={styles.bannerText}>
              🎤{' '}
              {pendingNotes.length === 1
                ? t.voice.pendingOne
                : format(t.voice.pendingMany, { n: pendingNotes.length })}
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.flex} pointerEvents="none" />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.voice.title}
          onPress={() => router.push('/voice')}
          style={({ pressed }) => [styles.mic, pressed && { backgroundColor: colors.primaryPressed }]}
        >
          <Text style={styles.micIcon}>🎤</Text>
        </Pressable>
      </SafeAreaView>

      <SidePanel open={panelOpen} onOpen={openPanel} onClose={closePanel} title={t.apiaries.title}>
        <ApiaryList
          apiaries={apiaries}
          onOpen={openApiary}
          onAdd={() => {
            setPanelOpen(false);
            router.push('/apiaries/new');
          }}
        />
      </SidePanel>
    </View>
  );
}

const styles = StyleSheet.create({
<<<<<<< Updated upstream:frontend/src/app/(app)/(tabs)/index.tsx
  loadingBox: { minHeight: 160, gap: space.md },
=======
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: space.md, gap: space.sm },
  headerButton: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  headerIcon: { fontSize: font.title, color: colors.text },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  listButton: {
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  listButtonText: { fontSize: font.body, fontWeight: '700', color: colors.text },
  banner: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  voiceBanner: { borderColor: colors.primaryPressed, borderWidth: 2 },
  bannerText: { fontSize: font.body, color: colors.text },
  mic: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.surface,
    elevation: 6,
  },
  micIcon: { fontSize: 42 },
>>>>>>> Stashed changes:frontend/src/app/(app)/index.tsx
});
