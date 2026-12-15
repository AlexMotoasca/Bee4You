import * as Haptics from 'expo-haptics';

import type { VoiceHaptic } from './api';

/**
 * Exactly three vibration patterns (FrontendArchitect.md §9.4), distinguishable with the
 * phone in a pocket and gloves on.
 */
export async function vibrate(kind: VoiceHaptic): Promise<void> {
  try {
    if (kind === 'saved') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'needs_answer') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await new Promise((r) => setTimeout(r, 140));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch {
    // Haptics are a bonus; never break the flow over them.
  }
}
