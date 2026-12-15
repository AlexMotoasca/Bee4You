import { router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { colors, font, radius, space, touch } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, space.sm);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#FFF7E0' },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, fontWeight: '800' },
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.settings.title}
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.profileButton, pressed && styles.profileButtonPressed]}
          >
            <Text style={styles.profileIcon}>⚙</Text>
          </Pressable>
        ),
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: touch.min + space.xs + bottomPad,
          paddingTop: space.xs,
          paddingBottom: bottomPad,
        },
        tabBarActiveTintColor: colors.primaryPressed,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: font.xs, fontWeight: '700' },
      }}
    >
      {/* Home = the map (swipe left from the right edge for the apiary panel). */}
      <Tabs.Screen
        name="index"
        options={{
          title: t.map.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>◎</Text>,
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: t.apiaries.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>⬡</Text>,
        }}
      />
      <Tabs.Screen
        name="colonies"
        options={{
          title: t.colonies.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>🐝</Text>,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  profileButton: {
    width: 42,
    height: 42,
    marginRight: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButtonPressed: {
    backgroundColor: colors.primary,
  },
  profileIcon: {
    fontSize: font.large,
    color: colors.text,
  },
});
