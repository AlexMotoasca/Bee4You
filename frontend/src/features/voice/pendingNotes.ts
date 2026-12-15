import { useQuery } from '@powersync/react-native';

import { db } from '@/db/powersync';
import { newId, nowIso } from '@/lib/ids';

/** Voice notes still waiting for the user to confirm them (offline or interrupted entries). */
export function usePendingVoiceNotes() {
  return useQuery<{ id: string; transcript: string; status: string; created_at: string }>(
    `SELECT id, transcript, status, created_at FROM voice_notes
      WHERE deleted_at IS NULL AND status IN ('pending', 'needs_answer', 'needs_confirmation', 'failed')
      ORDER BY created_at`,
  );
}

export type VoiceNoteInput = {
  transcript: string;
  locale: string;
  colonyId: string | null;
  apiaryId: string | null;
};

/** Keep what the user said when the assistant can't be reached; confirmed later, never auto-saved. */
export async function savePendingVoiceNote(userId: string, input: VoiceNoteInput): Promise<string> {
  const id = newId();
  const now = nowIso();
  await db.execute(
    `INSERT INTO voice_notes (id, owner_id, transcript, locale, context_colony_id, context_apiary_id,
                              status, created_at, updated_at, client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
    [id, userId, input.transcript.trim().slice(0, 4000), input.locale, input.colonyId, input.apiaryId, now, now, now],
  );
  return id;
}
