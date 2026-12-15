import * as SecureStore from 'expo-secure-store';
import * as Speech from 'expo-speech';

import { ONLINE_VOICES, type OnlineVoice, speakOnline, stopOnline } from './onlineVoice';

/**
 * Text-to-speech on the phone (free, works offline). Groq's TTS has no Romanian, so the
 * assistant uses the best Romanian voice installed on the device (FrontendArchitect.md §9.5).
 *
 * Google's engine often lists ONE speaker several times (e.g. ro-ro-x-vfv-local,
 * ro-ro-x-vfv-network and the ro-RO-language alias): they sound identical, so voices are
 * grouped by speaker, and pitch / speed give audible variety.
 *
 * Engine "online" = Groq Orpheus through the backend (natural, but an English model, so
 * Romanian has an accent). It needs signal; on any failure the phone voice speaks instead.
 */

export type Engine = 'phone' | 'online';
export const ENGINES: readonly Engine[] = ['phone', 'online'];

export type VoiceOption = { id: string; speaker: string; quality: 'Default' | 'Enhanced'; network: boolean };

export type Tone = 'low' | 'normal' | 'high';
export type Pace = 'slow' | 'normal' | 'fast';
export const TONES: readonly Tone[] = ['low', 'normal', 'high'];
export const PACES: readonly Pace[] = ['slow', 'normal', 'fast'];
const PITCH: Record<Tone, number> = { low: 0.82, normal: 1, high: 1.18 };
const RATE: Record<Pace, number> = { slow: 0.8, normal: 0.95, fast: 1.15 };

export type VoicePrefs = { engine: Engine; voice: string | null; tone: Tone; pace: Pace; onlineVoice: OnlineVoice };
const DEFAULT_PREFS: VoicePrefs = { engine: 'phone', voice: null, tone: 'normal', pace: 'normal', onlineVoice: 'hannah' };

const STORE_KEY = (locale: string) => `tts.prefs.${locale.replace(/[^A-Za-z0-9]/g, '_')}`;

/** "ro-RO" matches "ro_RO", "ro-ro", "ro". */
function sameLanguage(voiceLang: string, locale: string): boolean {
  const lang = (s: string) => s.replace('_', '-').toLowerCase().split('-')[0];
  return lang(voiceLang) === lang(locale);
}

/** Google voice names carry the speaker: "ro-ro-x-vfv-local" -> "vfv". Others: the whole name. */
export function speakerOf(id: string): string {
  const m = /-x-([a-z0-9]+)-(?:local|network)$/i.exec(id);
  if (m?.[1]) return m[1].toLowerCase();
  if (/-language$/i.test(id)) return 'default';
  return id.toLowerCase();
}

/**
 * Distinct speakers for a language, best variant of each first (enhanced > on-device >
 * exact region). The "-language" alias only counts if it is the only one.
 */
export function rankVoices(
  voices: Pick<Speech.Voice, 'identifier' | 'language' | 'quality'>[],
  locale: string,
): VoiceOption[] {
  const region = locale.replace('_', '-').toLowerCase();
  const ranked = voices
    .filter((v) => sameLanguage(v.language, locale))
    .map((v) => {
      const network = /network/i.test(v.identifier);
      const enhanced = v.quality === Speech.VoiceQuality.Enhanced;
      const score =
        (enhanced ? 4 : 0) +
        (network ? 0 : 2) + // on-device keeps working in the apiary without signal
        (v.language.replace('_', '-').toLowerCase() === region ? 1 : 0);
      const option: VoiceOption = {
        id: v.identifier,
        speaker: speakerOf(v.identifier),
        quality: enhanced ? 'Enhanced' : 'Default',
        network,
      };
      return { option, score };
    })
    .sort((a, b) => b.score - a.score || a.option.id.localeCompare(b.option.id))
    .map((r) => r.option);

  const seen = new Set<string>();
  const distinct = ranked.filter((o) => !seen.has(o.speaker) && seen.add(o.speaker));
  const real = distinct.filter((o) => o.speaker !== 'default');
  return real.length > 0 ? real : distinct;
}

export async function listVoices(locale: string): Promise<VoiceOption[]> {
  try {
    const all = await Speech.getAvailableVoicesAsync();
    if (__DEV__) {
      console.log(
        '[tts] voices for',
        locale,
        all.filter((v) => sameLanguage(v.language, locale)).map((v) => `${v.identifier} (${v.quality})`),
      );
    }
    return rankVoices(all, locale);
  } catch {
    return [];
  }
}

const cache = new Map<string, VoicePrefs>();

/** Saved choice (voice still installed? else the best one), tone and pace. */
export async function voicePrefs(locale: string): Promise<VoicePrefs> {
  const hit = cache.get(locale);
  if (hit) return hit;
  const [options, raw] = await Promise.all([
    listVoices(locale),
    SecureStore.getItemAsync(STORE_KEY(locale)).catch(() => null),
  ]);
  let saved: Partial<VoicePrefs> = {};
  try {
    saved = raw ? (JSON.parse(raw) as Partial<VoicePrefs>) : {};
  } catch {
    saved = {};
  }
  const prefs: VoicePrefs = {
    engine: saved.engine && ENGINES.includes(saved.engine) ? saved.engine : DEFAULT_PREFS.engine,
    onlineVoice:
      saved.onlineVoice && ONLINE_VOICES.includes(saved.onlineVoice) ? saved.onlineVoice : DEFAULT_PREFS.onlineVoice,
    voice: options.find((o) => o.id === saved.voice)?.id ?? options[0]?.id ?? null,
    tone: saved.tone && TONES.includes(saved.tone) ? saved.tone : DEFAULT_PREFS.tone,
    pace: saved.pace && PACES.includes(saved.pace) ? saved.pace : DEFAULT_PREFS.pace,
  };
  cache.set(locale, prefs);
  return prefs;
}

export async function saveVoicePrefs(locale: string, prefs: VoicePrefs): Promise<void> {
  cache.set(locale, prefs);
  await SecureStore.setItemAsync(STORE_KEY(locale), JSON.stringify(prefs)).catch(() => {});
}

/** Read text aloud in the user's language; resolves when done (or stopped / failed). */
export async function speak(text: string, locale: string, override?: VoicePrefs): Promise<void> {
  if (!text.trim()) return;
  const p = override ?? (await voicePrefs(locale));
  if (p.engine === 'online') {
    try {
      await speakOnline(text, p.onlineVoice);
      return;
    } catch (e) {
      if (__DEV__) console.log('[tts] online voice failed, using the phone voice:', String(e));
    }
  }
  await new Promise<void>((resolve) => {
    Speech.speak(text, {
      language: locale,
      ...(p.voice ? { voice: p.voice } : {}),
      pitch: PITCH[p.tone],
      rate: RATE[p.pace],
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function stopSpeaking(): void {
  stopOnline();
  void Speech.stop();
}
