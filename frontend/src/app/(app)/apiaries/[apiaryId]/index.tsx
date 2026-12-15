import { router, Stack, useLocalSearchParams } from 'expo-router';
<<<<<<< Updated upstream
import { Pressable, StyleSheet, Text } from 'react-native';
=======
import { StyleSheet, View } from 'react-native';
>>>>>>> Stashed changes

import { ApiariesMap } from '@/components/maps/ApiariesMap';
import { BigButton, ListRow, Loading, Muted, Screen, SectionTitle } from '@/components/ui';
import { pointOf, useApiary } from '@/features/apiaries/apiaries';
import { useColoniesAt } from '@/features/colonies/colonies';
import { useI18n } from '@/i18n';
<<<<<<< Updated upstream
import { colors, font, touch } from '@/theme/tokens';
=======
import { colors, radius } from '@/theme/tokens';
>>>>>>> Stashed changes

/** One apiary: where it is, and the hives placed here now. */
export default function ApiaryScreen() {
  const { t } = useI18n();
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  const { apiary, isLoading } = useApiary(apiaryId);
  const { data: colonies } = useColoniesAt(apiaryId);

  if (isLoading) return <Loading label={t.common.loading} />;

  const point = apiary ? pointOf(apiary) : null;
  const openLocation = () =>
    router.push({ pathname: '/apiaries/[apiaryId]/location', params: { apiaryId } });

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: apiary?.name ?? '',
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.common.edit}
              onPress={() =>
                router.push({ pathname: '/apiaries/[apiaryId]/edit', params: { apiaryId } })
              }
              style={styles.headerButton}
            >
              <Text style={styles.headerText}>{t.common.edit}</Text>
            </Pressable>
          ),
        }}
      />
      {apiary ? <Muted>{t.apiaries.kinds[apiary.kind] ?? apiary.kind}</Muted> : null}
      {apiary?.lat !== null && apiary?.lng !== null && apiary ? (
        <Muted>{`${apiary.lat.toFixed(4)}, ${apiary.lng.toFixed(4)}`}</Muted>
      ) : null}
      {apiary?.notes ? <Muted>{apiary.notes}</Muted> : null}

      <BigButton
        label={t.voice.talk}
        onPress={() => router.push({ pathname: '/voice', params: { apiaryId } })}
      />

      <SectionTitle>{t.map.location}</SectionTitle>
      {apiary && point ? (
        <View style={styles.mini}>
          {/* key: re-center the mini map when the location changes */}
          <ApiariesMap key={`${point.lat},${point.lng}`} apiaries={[apiary]} interactive={false} />
        </View>
      ) : (
        <Muted>{t.map.noLocation}</Muted>
      )}
      <BigButton
        variant="secondary"
        label={`📍 ${point ? t.map.changeLocation : t.map.setLocation}`}
        onPress={openLocation}
      />

      <SectionTitle>{t.colonies.hivesHere}</SectionTitle>
      {colonies.length === 0 ? (
        <Muted>{t.colonies.empty}</Muted>
      ) : (
        colonies.map((c) => (
          <ListRow
            key={c.id}
            title={c.label}
            subtitle={c.status === 'active' ? null : t.colonies.statuses[c.status]}
            right={c.number !== null ? `#${c.number}` : null}
            onPress={() => router.push({ pathname: '/colonies/[colonyId]', params: { colonyId: c.id } })}
          />
        ))
      )}

      <BigButton
        label={`+ ${t.colonies.add}`}
        onPress={() => router.push({ pathname: '/colonies/new', params: { apiaryId } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
<<<<<<< Updated upstream
  headerButton: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  headerText: { fontSize: font.body, fontWeight: '700', color: colors.text },
=======
  mini: {
    height: 200,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.border,
  },
>>>>>>> Stashed changes
});
