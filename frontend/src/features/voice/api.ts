import { ApiError, apiJson } from '@/lib/api';
import { getAccessToken, supabase } from '@/lib/supabase';

/** One assistant turn (backend `VoiceTurn`, FrontendArchitect.md §9.2). */
export type TurnStatus = 'question' | 'confirm' | 'not_understood' | 'saved' | 'cancelled';
export type VoiceHaptic = 'saved' | 'needs_answer' | 'not_understood';

export type VoiceTurn = {
  thread_id: string;
  status: TurnStatus;
  speak: string;
  haptic: VoiceHaptic;
  draft: Record<string, unknown> | null;
  record: { table: string; id: string } | null;
};

export type VoiceContext = { colony_id: string | null; apiary_id: string | null };

/**
 * Why a call failed, in terms the voice screen acts on:
 * - offline: no network / timeout -> keep the words as a pending voice note
 * - unavailable: assistant (Groq) down -> same as offline
 * - gone: the conversation no longer exists -> start over
 * - save_failed: assistant understood but the record was invalid -> show the draft
 */
export type VoiceFailure = 'offline' | 'unavailable' | 'gone' | 'save_failed' | 'error';

export class VoiceCallError extends Error {
  constructor(
    readonly kind: VoiceFailure,
    message: string,
  ) {
    super(message);
    this.name = 'VoiceCallError';
  }
}

export function classifyVoiceError(e: unknown): VoiceFailure {
  if (e instanceof ApiError) {
    if (e.status === 503) return 'unavailable';
    if (e.status === 404) return 'gone';
    if (e.status === 422 && e.code === 'voice_save_failed') return 'save_failed';
    if (e.status >= 500) return 'unavailable';
    return 'error';
  }
  // fetch throws TypeError("Network request failed"); our timeout aborts with AbortError.
  return 'offline';
}

async function call<T>(path: string, method: 'GET' | 'POST', body?: unknown): Promise<T> {
  const run = async () => {
    const token = await getAccessToken();
    if (!token) throw new ApiError(401, 'unauthorized', 'Not signed in');
    return apiJson<T>(path, { method, body, token, timeoutMs: 25_000 });
  };
  try {
    try {
      return await run();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await supabase.auth.refreshSession();
        return await run();
      }
      throw e;
    }
  } catch (e) {
    throw new VoiceCallError(classifyVoiceError(e), e instanceof Error ? e.message : String(e));
  }
}

export function startVoiceSession(transcript: string, context: VoiceContext, locale: string) {
  return call<VoiceTurn>('/v1/voice/sessions', 'POST', {
    transcript,
    context,
    locale,
    client_time: new Date().toISOString(),
  });
}

/** Safe to repeat: replying to a finished conversation returns its final turn again. */
export function replyVoiceSession(threadId: string, text: string) {
  return call<VoiceTurn>(`/v1/voice/sessions/${threadId}/reply`, 'POST', { text });
}

/** Start (or resume) the conversation for a voice note recorded offline. */
export function processVoiceNote(noteId: string) {
  return call<VoiceTurn>(`/v1/voice/notes/${noteId}/process`, 'POST');
}
