import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { useI18n } from '@/i18n';
import { colors, font, touch } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          minHeight: touch.min,
        },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: font.small, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.apiaries.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>🐝</Text>,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t.map.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: font.large }}>🗺</Text>,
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
