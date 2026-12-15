import * as Haptics from 'expo-haptics';

/**
 * Touch feedback (vibrations) for the whole app. Short and distinct so they can be told
 * apart with gloves on. Voice has its own three patterns in features/voice/haptics.ts.
 * Haptics are best-effort: a phone without a motor simply does nothing.
 */
export const feedback = {
  /** Selecting a chip, a tab, a list row. */
  select: () => void Haptics.selectionAsync().catch(() => {}),
  /** Pressing a button or a tile. */
  press: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  /** Medium thump: sending what was said. */
  medium: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  /** A stronger thump: long-press, starting the microphone. */
  heavy: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}),
  /** Something was saved. */
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  /** Needs attention (e.g. queen not seen, confirm a delete). */
  warning: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
  /** Failed. */
  error: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};
