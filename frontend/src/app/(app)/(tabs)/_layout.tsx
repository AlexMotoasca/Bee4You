import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { useI18n } from '@/i18n';
import { colors, font, space, touch } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, fontWeight: '800' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          minHeight: touch.min + space.sm,
          paddingTop: space.xs,
          paddingBottom: space.sm,
        },
        tabBarActiveTintColor: colors.primaryPressed,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: font.xs, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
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
      <Tabs.Screen
        name="map"
        options={{
          title: t.map.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>◎</Text>,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.settings.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>⚙</Text>,
        }}
      />
    </Tabs>
  );
}
