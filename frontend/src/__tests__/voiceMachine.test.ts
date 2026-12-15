import { classifyVoiceError, type VoiceTurn } from '@/features/voice/api';
import { initialVoiceState, isOpenTurn, voiceReducer, type VoiceState } from '@/features/voice/machine';
import { ApiError } from '@/lib/api';

jest.mock('@/lib/supabase', () => ({ getAccessToken: jest.fn(), supabase: { auth: {} } }));
jest.mock('@/lib/env', () => ({ env: { apiUrl: 'https://api.test' } }));

const turn = (status: VoiceTurn['status'], speak = '…'): VoiceTurn => ({
  thread_id: 't-1',
  status,
  speak,
  haptic: status === 'saved' ? 'saved' : 'needs_answer',
  draft: null,
  record: status === 'saved' ? { table: 'treatments', id: 'r-1' } : null,
});

function run(actions: Parameters<typeof voiceReducer>[1][], from: VoiceState = initialVoiceState) {
  return actions.reduce(voiceReducer, from);
}

describe('voice conversation', () => {
  it('question -> answer -> confirm -> saved', () => {
    let s = run([
      { type: 'listen' },
      { type: 'heard', text: 'Stupul 7, acid oxalic' },
      { type: 'sent', text: 'Stupul 7, acid oxalic' },
      { type: 'turn', turn: turn('question', 'Cât ai folosit?') },
    ]);
    expect(s.phase).toBe('speaking');
    s = voiceReducer(s, { type: 'spoken' });
    expect(s.phase).toBe('awaiting'); // hold to answer
    s = run(
      [
        { type: 'listen' },
        { type: 'sent', text: 'cinci mililitri' },
        { type: 'turn', turn: turn('confirm', '… Salvez?') },
        { type: 'spoken' },
        { type: 'listen' },
        { type: 'sent', text: 'da' },
        { type: 'turn', turn: turn('saved', 'Salvat.') },
        { type: 'spoken' },
      ],
      s,
    );
    expect(s.phase).toBe('finished');
    expect(s.threadId).toBe('t-1');
    expect(s.log.map((l) => l.who)).toEqual(['me', 'bee', 'me', 'bee', 'me', 'bee']);
  });

  it('nothing heard keeps the conversation going', () => {
    const awaiting = run([
      { type: 'sent', text: 'x' },
      { type: 'turn', turn: turn('question') },
      { type: 'spoken' },
    ]);
    const s = run([{ type: 'listen' }, { type: 'nothingHeard', message: 'n-am auzit' }], awaiting);
    expect(s.phase).toBe('awaiting');
    expect(s.problem).toBe('n-am auzit');
    expect(s.threadId).toBe('t-1');
  });

  it('offline before any answer -> saved for later', () => {
    const s = run([{ type: 'sent', text: 'Stupul 3, matca văzută' }, { type: 'savedForLater', message: 'păstrat' }]);
    expect(s.phase).toBe('savedForLater');
  });

  it('a failed reply returns to "hold to answer", an expired one starts over', () => {
    const awaiting = run([{ type: 'sent', text: 'x' }, { type: 'turn', turn: turn('confirm') }, { type: 'spoken' }]);
    const offline = run([{ type: 'sent', text: 'da' }, { type: 'failed', kind: 'offline', message: 'retry' }], awaiting);
    expect(offline.phase).toBe('awaiting');
    expect(offline.threadId).toBe('t-1');
    const gone = voiceReducer(offline, { type: 'failed', kind: 'gone', message: 'expired' });
    expect(gone.threadId).toBeNull();
    expect(gone.phase).toBe('idle');
  });

  it('open turns', () => {
    expect(isOpenTurn(turn('question'))).toBe(true);
    expect(isOpenTurn(turn('not_understood'))).toBe(true);
    expect(isOpenTurn(turn('saved'))).toBe(false);
    expect(isOpenTurn(null)).toBe(false);
  });
});

describe('classifyVoiceError', () => {
  it('maps API and network failures to what the screen does', () => {
    expect(classifyVoiceError(new ApiError(503, 'assistant_unavailable', 'x'))).toBe('unavailable');
    expect(classifyVoiceError(new ApiError(404, 'not_found', 'x'))).toBe('gone');
    expect(classifyVoiceError(new ApiError(422, 'voice_save_failed', 'x'))).toBe('save_failed');
    expect(classifyVoiceError(new ApiError(400, 'bad', 'x'))).toBe('error');
    expect(classifyVoiceError(new TypeError('Network request failed'))).toBe('offline');
  });
});
