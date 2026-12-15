import { router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HiveIcon } from '@/components/brand/HiveIcon';
import { Logo } from '@/components/brand/Logo';
import { useI18n } from '@/i18n';
import { feedback } from '@/lib/feedback';
import { colors, font, radius, space, touch } from '@/theme/tokens';

/** Colour emoji tab icon: full when selected, faded otherwise. */
function TabEmoji({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: font.large, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>;
}

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, space.sm);

  return (
    <Tabs
      screenListeners={{ tabPress: () => feedback.select() }}
      screenOptions={{
        headerStyle: { backgroundColor: '#FFF7E0' },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, fontWeight: '800' },
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.settings.title}
            onPress={() => {
              feedback.select();
              router.push('/settings');
            }}
            style={({ pressed }) => [styles.profileButton, pressed && styles.profileButtonPressed]}
          >
            <Text style={styles.profileIcon}>⚙️</Text>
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
          headerTitle: () => <Logo size={30} />,
          tabBarIcon: ({ focused }) => <TabEmoji emoji="🗺️" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: t.apiaries.title,
          tabBarIcon: ({ focused }) => <HiveIcon size={22} dim={!focused} />,
        }}
      />
      <Tabs.Screen
        name="colonies"
        options={{
          title: t.colonies.title,
          tabBarIcon: ({ focused }) => <TabEmoji emoji="🐝" focused={focused} />,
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
