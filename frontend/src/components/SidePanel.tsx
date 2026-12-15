import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, font, space, touch } from '@/theme/tokens';

const WIDTH = Math.min(Dimensions.get('window').width * 0.88, 440);
/** Invisible strip on the right edge: swipe left from it to open the panel. */
const EDGE = 28;

type Props = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/**
 * Panel that slides in from the right over the map. Open: swipe left from the right edge
 * (or a button). Close: swipe it right, tap the dimmed map, or the ✕.
 * Built on React Native's own Animated + PanResponder (no extra native code).
 */
export function SidePanel({ open, onOpen, onClose, title, children }: Props) {
  const [x] = useState(() => new Animated.Value(WIDTH)); // WIDTH = hidden, 0 = shown

  useEffect(() => {
    Animated.spring(x, { toValue: open ? 0 : WIDTH, useNativeDriver: true, bounciness: 0 }).start();
  }, [open, x]);

  const edge = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx < -8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => x.setValue(Math.max(0, WIDTH + g.dx)),
        onPanResponderRelease: (_, g) => (g.dx < -WIDTH / 4 || g.vx < -0.5 ? onOpen() : onClose()),
        onPanResponderTerminate: () => onClose(),
      }),
    [onOpen, onClose, x],
  );

  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
        onPanResponderRelease: (_, g) => (g.dx > WIDTH / 4 || g.vx > 0.5 ? onClose() : onOpen()),
        onPanResponderTerminate: () => onOpen(),
      }),
    [onOpen, onClose, x],
  );

  const backdrop = x.interpolate({ inputRange: [0, WIDTH], outputRange: [0.35, 0] });

  return (
    <>
      {!open ? <View style={styles.edge} {...edge.panHandlers} /> : null}
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdrop }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="✕" />
      </Animated.View>
      <Animated.View style={[styles.panel, { transform: [{ translateX: x }] }]} {...drag.panHandlers}>
        <SafeAreaView edges={['top', 'bottom', 'right']} style={styles.fill}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="✕" onPress={onClose} style={styles.close}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <View style={styles.fill}>{children}</View>
        </SafeAreaView>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  edge: { position: 'absolute', top: 0, bottom: 0, right: 0, width: EDGE },
  backdrop: { backgroundColor: '#000' },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: WIDTH,
    backgroundColor: colors.background,
    borderLeftWidth: 1,
    borderColor: colors.border,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.lg,
  },
  title: { fontSize: font.title, fontWeight: '800', color: colors.text },
  close: { minWidth: touch.min, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: font.title, color: colors.text },
});
