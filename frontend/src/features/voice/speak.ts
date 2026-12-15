import * as Speech from 'expo-speech';

/** Read text aloud in the user's language; resolves when done (or stopped / failed). */
export function speak(text: string, locale: string): Promise<void> {
  return new Promise((resolve) => {
    if (!text.trim()) return resolve();
    Speech.speak(text, {
      language: locale,
      rate: 0.95,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function stopSpeaking(): void {
  void Speech.stop();
}
