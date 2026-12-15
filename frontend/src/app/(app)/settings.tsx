import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { type ReactNode } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { SyncBadge } from '@/components/SyncBadge';
import { BigButton, Choice, ListRow, Muted, Screen } from '@/components/ui';
import { useApiaries } from '@/features/apiaries/apiaries';
import { useAuth, useUserId } from '@/features/auth/AuthProvider';
import { useAllColonies } from '@/features/colonies/colonies';
import { saveLocale } from '@/features/profile/profile';
import { useRejections, useSyncSummary } from '@/features/sync/sync';
import { VoiceChooser } from '@/features/voice/VoiceChooser';
import { format, formatDay, type Locale, LOCALES, useI18n } from '@/i18n';
import { parseDbDate } from '@/lib/ids';
import { colors, font, radius, shadow, space } from '@/theme/tokens';

const LANGUAGE_NAMES: Record<Locale, string> = { 'ro-RO': '🇷🇴 Română', 'en-US': '🇬🇧 English' };

/** A white rounded group with an icon + title, like the phone's own settings. */
function Section({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionIcon}>
          <Text style={styles.sectionIconText}>{icon}</Text>
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Stat({ value, label, icon }: { value: number; label: string; icon: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export default function SettingsScreen() {
  const { t, locale, setLocale } = useI18n();
  const userId = useUserId();
  const { session, signOut, pendingUploads, devOfflineMode } = useAuth();
  const { lastSyncedAt } = useSyncSummary();
  const { data: rejections } = useRejections();
  const { data: apiaries } = useApiaries();
  const { data: colonies } = useAllColonies();

  const activeHives = colonies.filter((c) => c.status === 'active');
  const email = session?.user.email ?? (devOfflineMode ? 'offline' : '');

  function changeLanguage(next: Locale) {
    setLocale(next);
    void saveLocale(userId, next); // syncs to other devices and the voice assistant
  }

  async function confirmSignOut() {
    const pending = await pendingUploads();
    if (pending === 0) return signOut();
    Alert.alert(t.settings.signOut, format(t.settings.signOutUnsynced, { n: pending }), [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.settings.signOutAnyway, style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t.settings.title }} />

      {/* Profile card: brand, who is signed in */}
      <View style={styles.hero}>
        <Text style={styles.heroComb}>⬢</Text>
        <Logo size={56} tagline={t.settings.tagline} />
        {email ? (
          <View style={styles.account}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{email.slice(0, 1).toUpperCase()}</Text>
            </View>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          </View>
        ) : null}
      </View>

      <Section icon="📊" title={t.settings.stats}>
        <View style={styles.stats}>
          <Stat icon="🏡" value={apiaries.length} label={t.settings.statApiaries} />
          <Stat icon="🐝" value={activeHives.length} label={t.settings.statHives} />
        </View>
      </Section>

      <Section icon="🌐" title={t.settings.language}>
        <Choice
          label=""
          value={locale}
          onChange={changeLanguage}
          options={LOCALES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }))}
        />
      </Section>

      <Section icon="🔊" title={t.settings.ttsTitle}>
        <VoiceChooser />
      </Section>

      <Section icon="🔄" title={t.settings.sync}>
        <SyncBadge />
        {lastSyncedAt ? (
          <Muted>
            {format(t.settings.lastSynced, {
              when: `${formatDay(lastSyncedAt, locale, t.common.today)} ${lastSyncedAt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`,
            })}
          </Muted>
        ) : null}
        {rejections.length > 0 ? (
          <>
            <Text style={styles.subTitle}>{t.settings.rejected}</Text>
            {rejections.map((r) => (
              <ListRow
                key={r.id}
                title={`${r.table_name} · ${r.op}`}
                subtitle={`${formatDay(parseDbDate(r.created_at), locale, t.common.today)} · ${r.error}`}
              />
            ))}
          </>
        ) : null}
      </Section>

      <Section icon="📱" title={t.settings.appSection}>
        <Muted>{`📳 ${t.settings.haptics}`}</Muted>
        <Muted>{format(t.settings.version, { v: Constants.expoConfig?.version ?? '—' })}</Muted>
      </Section>

      <BigButton variant="danger" label={`🚪 ${t.settings.signOut}`} onPress={confirmSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: space.lg,
    gap: space.md,
    overflow: 'hidden',
    ...shadow,
  },
  heroComb: { position: 'absolute', right: -30, top: -50, fontSize: 190, color: '#FDE68A', opacity: 0.8 },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: radius.pill,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '900', color: colors.onPrimary },
  email: { fontSize: font.small, fontWeight: '700', color: colors.text, flexShrink: 1 },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.md,
    ...shadow,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIconText: { fontSize: 18 },
  sectionTitle: { fontSize: font.large, fontWeight: '800', color: colors.text },
  subTitle: { fontSize: font.small, fontWeight: '800', color: colors.danger },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    gap: 2,
  },
  statIcon: { fontSize: 22 },
  statValue: { fontSize: font.huge, fontWeight: '900', color: colors.text },
  statLabel: { fontSize: font.xs, color: colors.textMuted, textAlign: 'center', fontWeight: '600' },
});
