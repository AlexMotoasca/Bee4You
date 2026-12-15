import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useRef } from 'react';

/** Google's recognizer handles Romanian well; Samsung phones may default to another one. */
const PREFERRED_SERVICES = ['com.google.android.tts', 'com.google.android.googlequicksearchbox'];

export type RecognitionResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'denied' | 'nothing' | 'offline-model' | 'unavailable' | 'error'; detail?: string };

function pickService(): string | undefined {
  try {
    const services = ExpoSpeechRecognitionModule.getSpeechRecognitionServices();
    return PREFERRED_SERVICES.find((s) => services.includes(s));
  } catch {
    return undefined;
  }
}

/**
 * Push-to-talk on the phone's own speech recognizer (works offline when the language's
 * on-device model is installed). `start()` on press, `stop()` on release -> final text.
 */
export function useRecognizer(onHeard: (text: string) => void) {
  const finals = useRef<string[]>([]);
  const interim = useRef('');
  const error = useRef<{ code: string; message: string } | null>(null);
  const waiter = useRef<((r: RecognitionResult) => void) | null>(null);

  const current = () => [...finals.current, interim.current].filter(Boolean).join(' ').trim();

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript?.trim() ?? '';
    if (event.isFinal) {
      if (text) finals.current.push(text);
      interim.current = '';
    } else {
      interim.current = text;
    }
    onHeard(current());
  });

  useSpeechRecognitionEvent('error', (event) => {
    // "aborted" is us stopping; "no-speech" is handled as "nothing heard".
    if (event.error !== 'aborted') error.current = { code: event.error, message: event.message };
  });

  useSpeechRecognitionEvent('end', () => {
    const resolve = waiter.current;
    waiter.current = null;
    if (!resolve) return;
    const text = current();
    const err = error.current;
    if (text) return resolve({ ok: true, text });
    if (!err || err.code === 'no-speech' || err.code === 'speech-timeout') return resolve({ ok: false, reason: 'nothing' });
    if (err.code === 'not-allowed') return resolve({ ok: false, reason: 'denied' });
    if (err.code === 'network' || err.code === 'language-not-supported') {
      return resolve({ ok: false, reason: 'offline-model', detail: err.message });
    }
    if (err.code === 'service-not-allowed') return resolve({ ok: false, reason: 'unavailable', detail: err.message });
    resolve({ ok: false, reason: 'error', detail: `${err.code}: ${err.message}` });
  });

  const start = useCallback(
    async (locale: string, hints: string[]): Promise<RecognitionResult | null> => {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) return { ok: false, reason: 'denied' };
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) return { ok: false, reason: 'unavailable' };
      finals.current = [];
      interim.current = '';
      error.current = null;
      ExpoSpeechRecognitionModule.start({
        lang: locale,
        interimResults: true,
        continuous: true, // keep listening while the button is held, through pauses
        addsPunctuation: false,
        contextualStrings: hints.slice(0, 100), // hive names, products: fewer misheard words
        androidRecognitionServicePackage: pickService(),
      });
      return null; // started
    },
    [],
  );

  /** Stop listening and get what was said (resolves on the recognizer's "end"). */
  const stop = useCallback(
    () =>
      new Promise<RecognitionResult>((resolve) => {
        waiter.current = resolve;
        ExpoSpeechRecognitionModule.stop();
        // Safety net: some recognizers never send "end" after a very short press.
        setTimeout(() => {
          if (waiter.current === resolve) {
            waiter.current = null;
            ExpoSpeechRecognitionModule.abort();
            const text = current();
            resolve(text ? { ok: true, text } : { ok: false, reason: 'nothing' });
          }
        }, 5000);
      }),
    [],
  );

  const cancel = useCallback(() => {
    waiter.current = null;
    ExpoSpeechRecognitionModule.abort();
  }, []);

  return { start, stop, cancel };
}

/** Offer to download the on-device model so recognition works without signal. */
export async function downloadOfflineModel(locale: string): Promise<string> {
  try {
    const result = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale });
    return result.status;
  } catch (e) {
    return e instanceof Error ? e.message : 'error';
  }
}
