import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useMemo, useRef } from 'react';

/** Google's recognizer handles Romanian well; Samsung phones may default to another one. */
const PREFERRED_SERVICES = ['com.google.android.tts', 'com.google.android.googlequicksearchbox'];

/** Restarts per listening turn, so a recognizer that keeps failing cannot loop forever. */
const MAX_RESTARTS = 40;

/** How long stop() waits for the recognizer's own "end" before giving up on it. */
const STOP_FALLBACK_MS = 2500;

export type RecognitionResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'denied' | 'nothing' | 'offline-model' | 'unavailable' | 'error'; detail?: string };

type RecognizerError = { code: string; message: string };

/** Errors that a restart cannot fix: stop listening and tell the user. */
export function isFatalRecognizerError(code: string): boolean {
  return ['not-allowed', 'service-not-allowed', 'network', 'language-not-supported', 'audio-capture'].includes(code);
}

/** What the user gets once listening is over: the text, or why there is none. */
export function recognitionResult(text: string, err: RecognizerError | null): RecognitionResult {
  if (text) return { ok: true, text };
  if (!err || err.code === 'no-speech' || err.code === 'speech-timeout') return { ok: false, reason: 'nothing' };
  if (err.code === 'not-allowed') return { ok: false, reason: 'denied' };
  if (err.code === 'network' || err.code === 'language-not-supported') {
    return { ok: false, reason: 'offline-model', detail: err.message };
  }
  if (err.code === 'service-not-allowed') return { ok: false, reason: 'unavailable', detail: err.message };
  return { ok: false, reason: 'error', detail: `${err.code}: ${err.message}` };
}

/** Join finished segments and the in-progress one into a single phrase. */
export function joinTranscript(finals: readonly string[], interim: string): string {
  return [...finals, interim].map((s) => s.trim()).filter(Boolean).join(' ');
}

function pickService(): string | undefined {
  try {
    const services = ExpoSpeechRecognitionModule.getSpeechRecognitionServices();
    return PREFERRED_SERVICES.find((s) => services.includes(s));
  } catch {
    return undefined;
  }
}

/**
 * Talk-to-record on the phone's own speech recognizer (works offline when the language's
 * on-device model is installed). `start()` begins, `stop()` ends -> the whole phrase.
 *
 * Android recognizers end a session by themselves after a pause. While the user still
 * wants to talk we restart it at once and keep the
 * words heard so far, so a sentence with pauses is not cut to its first word.
 */
export function useRecognizer(onHeard: (text: string) => void) {
  const finals = useRef<string[]>([]);
  const interim = useRef('');
  const error = useRef<RecognizerError | null>(null);
  const waiter = useRef<((r: RecognitionResult) => void) | null>(null);
  /** The user is talking: keep the recognizer alive until stop(). */
  const wanted = useRef(false);
  /** The native recognizer is running (between start and its "end"). */
  const running = useRef(false);
  const restarts = useRef(0);
  const options = useRef<{ lang: string; hints: string[]; service: string | undefined } | null>(null);

  const current = () => joinTranscript(finals.current, interim.current);

  /** Dev-only trace in the Metro terminal, to see what the phone's recognizer really sends. */
  const trace = (...args: unknown[]) => {
    if (__DEV__) console.log('[voice]', ...args);
  };

  const launch = useCallback(() => {
    const o = options.current;
    if (!o) return;
    running.current = true;
    ExpoSpeechRecognitionModule.start({
      lang: o.lang,
      interimResults: true,
      continuous: true, // keeps listening through pauses; if it still ends, we restart (below)
      addsPunctuation: false,
      contextualStrings: o.hints, // hive names, products: fewer misheard words
      androidRecognitionServicePackage: o.service,
    });
  }, []);

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript?.trim() ?? '';
    trace(event.isFinal ? 'final' : 'partial', JSON.stringify(text));
    if (event.isFinal) {
      if (text) finals.current.push(text);
      interim.current = '';
    } else {
      interim.current = text;
    }
    onHeard(current());
  });

  useSpeechRecognitionEvent('error', (event) => {
    trace('error', event.error, event.message);
    // "aborted" is us stopping. Silence while the user is still talking is not an error.
    if (event.error === 'aborted') return;
    if (wanted.current && !isFatalRecognizerError(event.error)) return;
    error.current = { code: event.error, message: event.message };
  });

  useSpeechRecognitionEvent('end', () => {
    trace('end', { wanted: wanted.current, waiting: !!waiter.current, sofar: current() });
    running.current = false;
    // A segment that never got its final result still counts.
    if (interim.current) {
      finals.current.push(interim.current);
      interim.current = '';
    }
    const resolve = waiter.current;
    if (resolve) {
      waiter.current = null;
      resolve(recognitionResult(current(), error.current));
      return;
    }
    // Ended by itself while the user is still talking: listen again, keep what we have.
    if (wanted.current && !error.current && restarts.current < MAX_RESTARTS) {
      restarts.current += 1;
      launch();
    }
  });

  const start = useCallback(
    async (locale: string, hints: string[]): Promise<RecognitionResult | null> => {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) return { ok: false, reason: 'denied' };
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) return { ok: false, reason: 'unavailable' };
      finals.current = [];
      interim.current = '';
      error.current = null;
      restarts.current = 0;
      wanted.current = true;
      options.current = { lang: locale, hints: hints.slice(0, 100), service: pickService() };
      trace('start', options.current.lang, 'service:', options.current.service ?? 'default');
      launch();
      return null; // started
    },
    [launch],
  );

  /** Stop listening and get everything that was said. */
  const stop = useCallback(
    () =>
      new Promise<RecognitionResult>((resolve) => {
        wanted.current = false;
        // Already ended by itself (e.g. after a pause): answer right away, no waiting.
        if (!running.current) {
          resolve(recognitionResult(current(), error.current));
          return;
        }
        waiter.current = resolve;
        ExpoSpeechRecognitionModule.stop(); // final result for the last words, then "end"
        // Safety net: some recognizers never send "end" after a very short session.
        setTimeout(() => {
          if (waiter.current === resolve) {
            waiter.current = null;
            running.current = false;
            ExpoSpeechRecognitionModule.abort();
            resolve(recognitionResult(current(), error.current));
          }
        }, STOP_FALLBACK_MS);
      }),
    [],
  );

  const cancel = useCallback(() => {
    wanted.current = false;
    waiter.current = null;
    running.current = false;
    ExpoSpeechRecognitionModule.abort();
  }, []);

  // Stable object: screens put it in effect deps, and a new object every render would
  // run their cleanup (which aborts listening) after the first word was heard.
  return useMemo(() => ({ start, stop, cancel }), [start, stop, cancel]);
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
