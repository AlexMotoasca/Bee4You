/**
 * Voice conversation state, as a pure reducer (tested without a phone).
 *
 *   idle --press--> listening --release--> thinking --turn--> speaking --done--> awaiting | finished
 *     ^                                       |                                    |
 *     |                          offline / assistant down -> savedForLater         |
 *     +------------------------------ press again (answer) <-----------------------+
 */
import type { TurnStatus, VoiceFailure, VoiceTurn } from './api';

export type Phase =
  | 'idle' // nothing said yet
  | 'listening' // button held, recognizer running
  | 'thinking' // waiting for the assistant
  | 'speaking' // reading the assistant's answer aloud
  | 'awaiting' // assistant asked something; hold the button to answer
  | 'finished' // saved or cancelled
  | 'savedForLater'; // no assistant reachable: kept as a pending voice note

export type LogEntry = { who: 'me' | 'bee'; text: string };

export type VoiceState = {
  phase: Phase;
  threadId: string | null;
  lastTurn: VoiceTurn | null;
  heard: string; // live transcript while listening
  log: LogEntry[];
  problem: string | null;
};

export type VoiceAction =
  | { type: 'listen' }
  | { type: 'heard'; text: string }
  | { type: 'sent'; text: string }
  | { type: 'nothingHeard'; message: string }
  | { type: 'recognitionFailed'; message: string }
  | { type: 'turn'; turn: VoiceTurn }
  | { type: 'spoken' }
  | { type: 'savedForLater'; message: string }
  | { type: 'failed'; kind: VoiceFailure; message: string }
  | { type: 'reset' };

export const initialVoiceState: VoiceState = {
  phase: 'idle',
  threadId: null,
  lastTurn: null,
  heard: '',
  log: [],
  problem: null,
};

const OPEN: readonly TurnStatus[] = ['question', 'confirm', 'not_understood'];

export function isOpenTurn(turn: VoiceTurn | null): boolean {
  return !!turn && OPEN.includes(turn.status);
}

/** Phase to return to when an attempt fails: keep the conversation if there is one. */
function resting(state: VoiceState): Phase {
  if (state.phase === 'finished') return 'finished';
  return isOpenTurn(state.lastTurn) ? 'awaiting' : 'idle';
}

export function voiceReducer(state: VoiceState, action: VoiceAction): VoiceState {
  switch (action.type) {
    case 'listen':
      return { ...state, phase: 'listening', heard: '', problem: null };
    case 'heard':
      return { ...state, heard: action.text };
    case 'sent':
      return {
        ...state,
        phase: 'thinking',
        heard: '',
        log: [...state.log, { who: 'me', text: action.text }],
      };
    case 'nothingHeard':
    case 'recognitionFailed':
      return { ...state, phase: resting(state), heard: '', problem: action.message };
    case 'turn':
      return {
        ...state,
        phase: 'speaking',
        threadId: action.turn.thread_id,
        lastTurn: action.turn,
        log: [...state.log, { who: 'bee', text: action.turn.speak }],
        problem: null,
      };
    case 'spoken':
      if (state.phase !== 'speaking') return state;
      return { ...state, phase: isOpenTurn(state.lastTurn) ? 'awaiting' : 'finished' };
    case 'savedForLater':
      return {
        ...state,
        phase: 'savedForLater',
        log: [...state.log, { who: 'bee', text: action.message }],
      };
    case 'failed':
      if (action.kind === 'gone') return { ...initialVoiceState, problem: action.message };
      return { ...state, phase: resting(state), problem: action.message };
    case 'reset':
      return initialVoiceState;
  }
}
