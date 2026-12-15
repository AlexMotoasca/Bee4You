import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ApiariesMap } from '@/components/maps/ApiariesMap';
import { SidePanel } from '@/components/SidePanel';
import { SyncBadge } from '@/components/SyncBadge';
import { Loading } from '@/components/ui';
import { ApiaryList } from '@/features/apiaries/ApiaryList';
import { type GeoPoint, useApiaries } from '@/features/apiaries/apiaries';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSyncSummary } from '@/features/sync/sync';
import { usePendingVoiceNotes } from '@/features/voice/pendingNotes';
import { format, useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';
import { colors, font, radius, space, touch } from '@/theme/tokens';

/**
 * Home = the map. Swipe left from the right edge (or "☰ Stupine") for the apiary list.
 * The big 🎤 starts a voice entry.
 */
export default function HomeScreen() {
  const { t } = useI18n();
  const { data: apiaries, isLoading } = useApiaries();
  const { devOfflineMode } = useAuth();
  const { hasSynced } = useSyncSummary();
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
      )}

      <View style={styles.overlay} pointerEvents="box-none">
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

        {!devOfflineMode && !hasSynced && apiaries.length === 0 ? (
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
          onPress={() => {
            feedback.heavy();
            router.push('/voice');
          }}
          style={({ pressed }) => [styles.mic, pressed && { backgroundColor: colors.primaryPressed }]}
        >
          <Text style={styles.micIcon}>🎤</Text>
        </Pressable>
      </View>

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
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: space.md, gap: space.sm },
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
});
