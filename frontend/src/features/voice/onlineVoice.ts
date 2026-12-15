import type { AudioPlayer } from 'expo-audio';
import type { File } from 'expo-file-system';

import { apiRequest } from '@/lib/api';
import { getAccessToken } from '@/lib/supabase';

/**
 * The online voice: Groq Orpheus via our backend (`POST /v1/voice/speak` -> WAV).
 * English model, so Romanian has an accent — the user picks it knowingly. Any failure
 * (no signal, server down, slow) throws, and speak.ts falls back to the phone voice.
 */

export type OnlineVoice = 'hannah' | 'diana' | 'autumn' | 'troy' | 'daniel' | 'austin';
export const ONLINE_VOICES: readonly OnlineVoice[] = ['hannah', 'diana', 'autumn', 'troy', 'daniel', 'austin'];

/** Long enough for a cold Vercel start + Groq, short enough not to leave the user waiting. */
const TIMEOUT_MS = 12_000;

let current: { player: AudioPlayer; file: File; finish: () => void } | null = null;

function cleanup() {
  const c = current;
  current = null;
  if (!c) return;
  try {
    c.player.pause();
    c.player.remove();
  } catch {
    // already released
  }
  try {
    if (c.file.exists) c.file.delete();
  } catch {
    // cache file: the OS cleans it anyway
  }
  c.finish();
}

async function fetchWav(text: string, voice: OnlineVoice): Promise<ArrayBuffer> {
  const token = await getAccessToken();
  if (!token) throw new Error('not signed in');
  const work = (async () => {
    const res = await apiRequest('/v1/voice/speak', {
      method: 'POST',
      body: { text, voice },
      token,
      timeoutMs: TIMEOUT_MS,
    });
    if (!res.ok) throw new Error(`speak HTTP ${res.status}`);
    return res.arrayBuffer();
  })();
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('speak timeout')), TIMEOUT_MS));
  return Promise.race([work, timeout]);
}

/**
 * Native modules are loaded lazily: an app build made before expo-audio was added would
 * otherwise crash at startup. Here it just throws, and the phone voice speaks instead.
 */
async function natives() {
  const [audio, fs] = await Promise.all([import('expo-audio'), import('expo-file-system')]);
  return { createAudioPlayer: audio.createAudioPlayer, File: fs.File, Paths: fs.Paths };
}

/** Download and play; resolves when playback ends or is stopped. Throws if it can't play. */
export async function speakOnline(text: string, voice: OnlineVoice): Promise<void> {
  const { createAudioPlayer, File, Paths } = await natives();
  const audio = await fetchWav(text, voice);
  stopOnline();
  const file = new File(Paths.cache, `tts-${Date.now()}.wav`);
  await file.write(new Uint8Array(audio));
  const player = createAudioPlayer(file.uri);
  await new Promise<void>((resolve) => {
    current = { player, file, finish: resolve };
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) cleanup();
    });
    player.play();
  });
}

export function stopOnline(): void {
  cleanup();
}
