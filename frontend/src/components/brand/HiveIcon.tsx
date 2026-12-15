import { StyleSheet, Text, View } from 'react-native';

/**
 * A small drawn beehive (roof + two boxes + entrance), pure React Native views so it scales
 * crisply and can be tinted. `mark` is a tiny corner badge (e.g. ✅ harvested today).
 */
export function HiveIcon({
  size = 36,
  color = '#FBBF24',
  mark,
  dim,
}: {
  size?: number;
  color?: string;
  mark?: string | null;
  dim?: boolean;
}) {
  const w = size;
  const roofH = size * 0.26;
  const boxH = size * 0.3;
  const line = Math.max(1, size * 0.05);
  const edge = '#78350F';
  return (
    <View style={[{ width: w, height: size }, dim && styles.dim]} accessibilityElementsHidden>
      <View
        style={{
          alignSelf: 'center',
          width: 0,
          height: 0,
          borderLeftWidth: w * 0.56,
          borderRightWidth: w * 0.56,
          borderBottomWidth: roofH,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: edge,
          marginHorizontal: -w * 0.06,
        }}
      />
      <View style={{ height: boxH, backgroundColor: color, borderWidth: line, borderColor: edge }} />
      <View
        style={{
          height: boxH,
          backgroundColor: color,
          borderWidth: line,
          borderTopWidth: 0,
          borderColor: edge,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View style={{ width: w * 0.36, height: boxH * 0.28, backgroundColor: '#451A03', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
      </View>
      <View style={{ height: size * 0.08, marginHorizontal: -w * 0.04, backgroundColor: '#78716C', borderRadius: 2 }} />
      {mark ? (
        <View style={[styles.mark, { width: size * 0.56, height: size * 0.56, borderRadius: size * 0.28, right: -size * 0.22, top: -size * 0.12 }]}>
          <Text style={{ fontSize: size * 0.32 }}>{mark}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { opacity: 0.45 },
  mark: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E7E2D8',
  },
});
