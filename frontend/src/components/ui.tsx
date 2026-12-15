/**
 * Modern, glove-friendly UI primitives (targets >= 56 dp, high sunlight contrast).
 * Screens compose these instead of styling raw components.
 */
import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { feedback } from '@/lib/feedback';
import { colors, font, radius, shadow, space, touch } from '@/theme/tokens';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <HoneyBackdrop />
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

type HexCell = { row: number; col: number; accent?: boolean; opacity?: number };

// Interlocking organic honeycomb clusters (top-right and bottom-left)
const TOP_RIGHT_CLUSTER: readonly HexCell[] = [
  { row: 0, col: 1, opacity: 0.32 },
  { row: 0, col: 2, accent: true, opacity: 0.42 },
  { row: 0, col: 3, opacity: 0.36 },
  { row: 1, col: 0, opacity: 0.22 },
  { row: 1, col: 1, opacity: 0.34 },
  { row: 1, col: 2, opacity: 0.4 },
  { row: 1, col: 3, accent: true, opacity: 0.38 },
  { row: 2, col: 1, accent: true, opacity: 0.3 },
  { row: 2, col: 2, opacity: 0.32 },
  { row: 2, col: 3, opacity: 0.28 },
  { row: 3, col: 2, opacity: 0.2 },
  { row: 3, col: 3, opacity: 0.24 },
];

const BOTTOM_LEFT_CLUSTER: readonly HexCell[] = [
  { row: 0, col: 0, opacity: 0.24 },
  { row: 0, col: 1, opacity: 0.2 },
  { row: 1, col: 0, opacity: 0.34 },
  { row: 1, col: 1, accent: true, opacity: 0.36 },
  { row: 1, col: 2, opacity: 0.24 },
  { row: 2, col: 0, accent: true, opacity: 0.4 },
  { row: 2, col: 1, opacity: 0.36 },
  { row: 2, col: 2, opacity: 0.3 },
  { row: 2, col: 3, opacity: 0.18 },
  { row: 3, col: 0, opacity: 0.38 },
  { row: 3, col: 1, opacity: 0.34 },
  { row: 3, col: 2, accent: true, opacity: 0.32 },
];

const HEX_W = 54;
const HEX_ROW_H = 44;

function HoneycombCluster({ cells, style }: { cells: readonly HexCell[]; style: object }) {
  return (
    <View style={style}>
      {cells.map((cell) => {
        const left = cell.col * HEX_W + (cell.row % 2 === 1 ? HEX_W / 2 : 0);
        const top = cell.row * HEX_ROW_H;
        const opacity = cell.opacity ?? 0.3;
        return (
          <View key={`${cell.row}-${cell.col}`} style={[styles.hexCell, { left, top, opacity }]}>
            <Text style={[styles.hexFill, cell.accent && styles.hexFillAccent]}>⬢</Text>
            <Text style={styles.hexOutline}>⬡</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Soft warm honey-to-cream gradient + organic interlocking honeycomb clusters (pure RN). */
function HoneyBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.gradBand, { top: 0, height: '30%', backgroundColor: '#FFF7E0' }]} />
      <View style={[styles.gradBand, { top: '24%', height: '28%', backgroundColor: '#FFF9EA', opacity: 0.85 }]} />
      <View style={[styles.gradBand, { top: '48%', height: '30%', backgroundColor: '#FDFBF5', opacity: 0.9 }]} />
      <HoneycombCluster cells={TOP_RIGHT_CLUSTER} style={styles.clusterTopRight} />
      <HoneycombCluster cells={BOTTOM_LEFT_CLUSTER} style={styles.clusterBottomLeft} />
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
};

export function BigButton({ label, onPress, variant = 'primary', disabled, busy }: ButtonProps) {
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={() => {
        if (variant === 'danger') feedback.warning();
        else feedback.press();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'primary' && pressed && { backgroundColor: colors.primaryPressed },
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'secondary' && pressed && { backgroundColor: colors.surfaceMuted },
        variant === 'danger' && styles.buttonDanger,
        variant === 'danger' && pressed && { opacity: 0.88 },
        inactive && styles.disabled,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={variant === 'danger' ? colors.onDanger : colors.onPrimary} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'secondary' && { color: colors.text },
            variant === 'danger' && { color: colors.onDanger },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  help,
  error,
  onFocus,
  onBlur,
  ...input
}: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          focused && styles.inputFocused,
          !!error && { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
          input.multiline && styles.inputMultiline,
        ]}
        accessibilityLabel={label}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...input}
      />
      {help ? <Text style={styles.help}>{help}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/** One-tap segmented choice between a few options (instead of a dropdown). */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choiceRow}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                feedback.select();
                onChange(o.value);
              }}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && !selected && { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  right,
  onPress,
}: {
  title: string;
  subtitle?: string | null;
  right?: string | null;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={
        onPress
          ? () => {
              feedback.select();
              onPress();
            }
          : undefined
      }
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.fill}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ? (
        <View style={styles.rowBadge}>
          <Text style={styles.rowRight}>{right}</Text>
        </View>
      ) : null}
      {onPress ? <Text style={styles.chevron}>›</Text> : null}
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <View style={styles.errorBox}>
      <Text style={styles.error}>{children}</Text>
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  gradBand: { position: 'absolute', left: 0, right: 0 },
  clusterTopRight: {
    position: 'absolute',
    top: -18,
    right: -14,
    width: HEX_W * 4 + 28,
    height: HEX_ROW_H * 4 + 24,
  },
  clusterBottomLeft: {
    position: 'absolute',
    bottom: -18,
    left: -18,
    width: HEX_W * 4 + 28,
    height: HEX_ROW_H * 4 + 24,
  },
  hexCell: {
    position: 'absolute',
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hexFill: {
    position: 'absolute',
    fontSize: 62,
    lineHeight: 64,
    color: '#FDE047',
  },
  hexFillAccent: {
    color: '#F59E0B',
  },
  hexOutline: {
    position: 'absolute',
    fontSize: 62,
    lineHeight: 64,
    color: '#92400E',
    opacity: 0.45,
  },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  fill: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.md,
    ...shadow,
  },
  button: {
    minHeight: touch.min,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
    ...shadow,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  buttonDanger: {
    backgroundColor: colors.danger,
  },
  buttonText: { fontSize: font.body, fontWeight: '700', color: colors.onPrimary, letterSpacing: 0.2 },
  disabled: { opacity: 0.45 },
  field: { gap: space.xs + 2 },
  label: { fontSize: font.small, fontWeight: '600', color: colors.text, marginLeft: 2 },
  input: {
    minHeight: touch.min,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.md,
    fontSize: font.body,
    color: colors.text,
  },
  inputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  help: { fontSize: font.xs, color: colors.textMuted, marginLeft: 2 },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  error: { fontSize: font.small, fontWeight: '600', color: colors.danger },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: touch.min - 4,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: { fontSize: font.small, fontWeight: '600', color: colors.textMuted },
  chipTextSelected: { color: colors.text, fontWeight: '700' },
  row: {
    minHeight: touch.min + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    ...shadow,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
    transform: [{ scale: 0.99 }],
  },
  rowTitle: { fontSize: font.body, fontWeight: '700', color: colors.text },
  rowSubtitle: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  rowBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
  },
  rowRight: { fontSize: font.xs, fontWeight: '700', color: colors.text },
  chevron: { fontSize: font.large, color: colors.textMuted, fontWeight: '600' },
  section: {
    fontSize: font.xs,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: space.sm,
    marginLeft: 2,
  },
  muted: { fontSize: font.small, color: colors.textMuted, lineHeight: 22 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
});
