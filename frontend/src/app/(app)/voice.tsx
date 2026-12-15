import { useQuery } from '@powersync/react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton, ErrorText, Muted } from '@/components/ui';
import { useApiary } from '@/features/apiaries/apiaries';
import { useUserId } from '@/features/auth/AuthProvider';
import { useColony } from '@/features/colonies/colonies';
import {
  processVoiceNote,
  replyVoiceSession,
  startVoiceSession,
  VoiceCallError,
  type VoiceTurn,
} from '@/features/voice/api';
import { vibrate } from '@/features/voice/haptics';
import { initialVoiceState, voiceReducer } from '@/features/voice/machine';
import { savePendingVoiceNote } from '@/features/voice/pendingNotes';
import { speak, stopSpeaking } from '@/features/voice/speak';
import { downloadOfflineModel, type RecognitionResult, useRecognizer } from '@/features/voice/useRecognizer';
import { format, useI18n } from '@/i18n';
import type { Strings } from '@/i18n/en';
import { feedback } from '@/lib/feedback';
import { colors, font, radius, space } from '@/theme/tokens';

type Params = { colonyId?: string; apiaryId?: string; noteId?: string };

/** Pressed at least this long = hold-to-talk (send on release); shorter = tap (tap again to send). */
const HOLD_MS = 600;

/**
 * Voice entry (FrontendArchitect.md §9). Tap the button, speak, tap again (or hold and release).
 * The assistant asks for anything missing, reads the entry back, and saves only on "da".
 * No signal / assistant down -> the words are kept as a pending voice note.
 */
export default function VoiceScreen() {
  const { t, locale } = useI18n();
  const userId = useUserId();
  const params = useLocalSearchParams<Params>();
  const colonyId = params.colonyId || null;
  const apiaryId = params.apiaryId || null;
  const noteId = params.noteId || null;
  const { colony } = useColony(colonyId ?? '');
  const { apiary } = useApiary(apiaryId ?? colony?.apiary_id ?? '');
  const hints = useQuery<{ n: string }>(
    `SELECT label AS n FROM colonies WHERE deleted_at IS NULL
     UNION SELECT name FROM apiaries WHERE deleted_at IS NULL
     UNION SELECT name FROM inventory_items WHERE deleted_at IS NULL`,
  ).data.map((r) => r.n);

  const [state, dispatch] = useReducer(voiceReducer, initialVoiceState);
  // Event handlers need the latest state without re-creating them on every render.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  /** True from the start of listening until we stop and send. */
  const talking = useRef(false);
  const pressedAt = useRef(0);
  /** Words already heard this turn (first words get a "I hear you" tick). */
  const heardSomething = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const starting = useRef<Promise<RecognitionResult | null> | null>(null);
  const [offlineModelHint, setOfflineModelHint] = useState(false);

  const recognizer = useRecognizer((text) => {
    if (text && !heardSomething.current) {
      heardSomething.current = true;
      feedback.select(); // "I hear you"
    }
    dispatch({ type: 'heard', text });
  });

  // Only when leaving the screen: stop the mic and the voice.
  const cancelRecognizer = recognizer.cancel;
  useEffect(
    () => () => {
      cancelRecognizer();
      stopSpeaking();
    },
    [cancelRecognizer],
  );

  const handleTurn = useCallback(
    async (turn: VoiceTurn) => {
      dispatch({ type: 'turn', turn });
      void vibrate(turn.haptic);
      await speak(turn.speak, locale);
      dispatch({ type: 'spoken' });
    },
    [locale],
  );

  const send = useCallback(
    async (text: string) => {
      dispatch({ type: 'sent', text });
      const threadId = stateRef.current.threadId;
      try {
        const turn = threadId
          ? await replyVoiceSession(threadId, text)
          : await startVoiceSession(text, { colony_id: colonyId, apiary_id: apiaryId }, locale);
        await handleTurn(turn);
      } catch (e) {
        const kind = e instanceof VoiceCallError ? e.kind : 'error';
        if ((kind === 'offline' || kind === 'unavailable') && !threadId && !noteId) {
          // Never lose what was said: keep it and confirm it later with the assistant.
          await savePendingVoiceNote(userId, { transcript: text, locale, colonyId, apiaryId });
          dispatch({ type: 'savedForLater', message: t.voice.savedForLater });
          void vibrate('saved');
          await speak(t.voice.savedForLater, locale);
          return;
        }
        const message =
          kind === 'offline' || kind === 'unavailable'
            ? t.voice.retryLater
            : kind === 'save_failed'
              ? t.voice.saveFailed
              : kind === 'gone'
                ? t.voice.gone
                : t.common.error;
        dispatch({ type: 'failed', kind, message });
        void vibrate('not_understood');
      }
    },
    [apiaryId, colonyId, handleTurn, locale, noteId, t, userId],
  );

  // Opened from a pending voice note: run (or resume) its conversation right away.
  useEffect(() => {
    if (!noteId) return;
    let alive = true;
    void (async () => {
      dispatch({ type: 'sent', text: '…' });
      try {
        const turn = await processVoiceNote(noteId);
        if (alive) await handleTurn(turn);
      } catch (e) {
        const kind = e instanceof VoiceCallError ? e.kind : 'error';
        if (alive) dispatch({ type: 'failed', kind, message: kind === 'offline' ? t.voice.retryLater : t.common.error });
      }
    })();
    return () => {
      alive = false;
    };
    // run once per note
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  function explain(result: Exclude<RecognitionResult, { ok: true }>): string {
    setOfflineModelHint(result.reason === 'offline-model');
    if (result.reason === 'denied') return t.voice.micDenied;
    if (result.reason === 'nothing') return t.voice.nothingHeard;
    if (result.reason === 'offline-model') return t.voice.offlineModel;
    if (result.reason === 'unavailable') return t.voice.unavailable;
    return `${t.common.error}${result.detail ? ` (${result.detail})` : ''}`;
  }

  /** Stop listening and send what was heard. */
  async function finishTalking() {
    if (!talking.current) return;
    talking.current = false;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    feedback.medium(); // sent
    await starting.current; // stopped before the recognizer finished starting
    const result = await recognizer.stop();
    if (result.ok) {
      setOfflineModelHint(false);
      await send(result.text);
    } else {
      dispatch({ type: result.reason === 'nothing' ? 'nothingHeard' : 'recognitionFailed', message: explain(result) });
      void vibrate('not_understood');
    }
  }

  /**
   * Tap = start, tap again = send (easy with gloves). Holding also works: release = send.
   */
  async function onPressIn() {
    if (talking.current) {
      await finishTalking();
      return;
    }
    const phase = stateRef.current.phase;
    if (phase === 'thinking' || phase === 'finished' || phase === 'savedForLater') return;
    talking.current = true;
    pressedAt.current = Date.now();
    stopSpeaking();
    heardSomething.current = false;
    feedback.heavy(); // listening now
    // Held long enough: a tick tells the user "release to send" works now.
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      if (talking.current) feedback.select();
    }, HOLD_MS);
    dispatch({ type: 'listen' });
    starting.current = recognizer.start(locale, hints);
    const failed = await starting.current;
    if (failed && !failed.ok) {
      talking.current = false;
      dispatch({ type: 'recognitionFailed', message: explain(failed) });
      void vibrate('not_understood');
    }
  }

  async function onPressOut() {
    // A short tap keeps listening; a long hold sends on release.
    if (talking.current && Date.now() - pressedAt.current >= HOLD_MS) await finishTalking();
  }

  const { phase, log, heard, problem, lastTurn } = state;
  const draftColonyId = typeof lastTurn?.draft?.colony_id === 'string' ? lastTurn.draft.colony_id : null;
  const canTalk = phase === 'idle' || phase === 'awaiting' || phase === 'listening' || phase === 'speaking';
  const hint = {
    idle: t.voice.holdToTalk,
    listening: t.voice.listening,
    thinking: t.voice.thinking,
    speaking: t.voice.holdToAnswer,
    awaiting: t.voice.holdToAnswer,
    finished: '',
    savedForLater: '',
  }[phase];

  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: t.voice.title, presentation: 'modal' }} />

      <ScrollView contentContainerStyle={styles.content}>
        {colony ? <Muted>{format(t.voice.contextHive, { hive: colony.label })}</Muted> : null}
        {!colony && apiary ? <Muted>{format(t.voice.contextApiary, { apiary: apiary.name })}</Muted> : null}
        {log.length === 0 && phase === 'idle' ? <Muted>{t.voice.example}</Muted> : null}

        {log.map((entry, i) => (
          <View key={i} style={[styles.bubble, entry.who === 'me' ? styles.me : styles.bee]}>
            <Text style={styles.bubbleText}>{entry.who === 'bee' ? `🐝 ${entry.text}` : entry.text}</Text>
          </View>
        ))}
        {phase === 'listening' && heard ? (
          <View style={[styles.bubble, styles.me, styles.live]}>
            <Text style={styles.bubbleText}>{heard}</Text>
          </View>
        ) : null}

        {lastTurn?.draft && phase !== 'finished' ? <DraftCard draft={lastTurn.draft} t={t} /> : null}

        {problem ? <ErrorText>{problem}</ErrorText> : null}
        {problem && offlineModelHint ? (
          <BigButton
            variant="secondary"
            label={t.voice.downloadModel}
            onPress={async () => {
              const status = await downloadOfflineModel(locale);
              dispatch({ type: 'failed', kind: 'error', message: format(t.voice.downloadStatus, { status }) });
            }}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {phase === 'finished' || phase === 'savedForLater' ? (
          <>
            {lastTurn?.status === 'saved' && draftColonyId ? (
              <BigButton
                variant="secondary"
                label={t.voice.viewHive}
                onPress={() =>
                  router.replace({ pathname: '/colonies/[colonyId]', params: { colonyId: draftColonyId } })
                }
              />
            ) : null}
            <BigButton variant="secondary" label={t.voice.again} onPress={() => dispatch({ type: 'reset' })} />
            <BigButton label={t.voice.done} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text style={styles.hint}>{hint}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.voice.holdToTalk}
              disabled={!canTalk}
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              style={[
                styles.mic,
                phase === 'listening' && styles.micListening,
                !canTalk && styles.micDisabled,
              ]}
            >
              <Text style={styles.micIcon}>{phase === 'thinking' ? '⏳' : '🎤'}</Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

/** What the assistant understood so far, in big text to glance at. */
function DraftCard({ draft, t }: { draft: Record<string, unknown>; t: Strings }) {
  const s = (k: string) => (typeof draft[k] === 'string' || typeof draft[k] === 'number' ? String(draft[k]) : null);
  const kind = s('kind');
  const rows: [string, string | null][] = [
    [t.voice.fields.what, kind && kind in t.voice.kinds ? t.voice.kinds[kind as keyof Strings['voice']['kinds']] : null],
    [t.voice.fields.hive, s('colony_label') ?? s('colony')],
    [t.voice.fields.apiary, s('apiary_name') ?? s('apiary')],
    [t.voice.fields.product, s('product_name') ?? s('product')],
    [t.voice.fields.amount, s('amount') ? `${s('amount')} ${s('unit') ?? ''}`.trim() : null],
  ];
  const shown = rows.filter((r): r is [string, string] => !!r[1]);
  if (shown.length === 0) return null;
  return (
    <View style={styles.draft}>
      {shown.map(([label, value]) => (
        <Text key={label} style={styles.draftRow}>
          <Text style={styles.draftLabel}>{label}: </Text>
          {value}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md },
  bubble: { padding: space.md, borderRadius: radius.lg, maxWidth: '90%' },
  me: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  bee: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  live: { opacity: 0.7 },
  bubbleText: { fontSize: font.large, color: colors.text },
  draft: {
    padding: space.md,
    gap: space.xs,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.primaryPressed,
    backgroundColor: colors.surface,
  },
  draftRow: { fontSize: font.large, color: colors.text },
  draftLabel: { fontWeight: '700' },
  footer: { padding: space.lg, gap: space.md, alignItems: 'stretch' },
  hint: { fontSize: font.body, color: colors.textMuted, textAlign: 'center' },
  mic: {
    alignSelf: 'center',
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 6,
    borderColor: colors.surface,
    elevation: 6,
  },
  micListening: { backgroundColor: colors.danger, transform: [{ scale: 1.08 }] },
  micDisabled: { opacity: 0.5 },
  micIcon: { fontSize: 64 },
});
