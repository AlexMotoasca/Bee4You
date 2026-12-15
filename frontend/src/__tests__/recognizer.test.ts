// jest.mock is hoisted above the import by babel-jest.
import { isFatalRecognizerError, joinTranscript, recognitionResult } from '@/features/voice/useRecognizer';

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {},
  useSpeechRecognitionEvent: jest.fn(),
}));

describe('joinTranscript', () => {
  it('keeps every segment, not just the first word', () => {
    expect(joinTranscript(['am dat', 'acid oxalic'], 'cinci mililitri')).toBe(
      'am dat acid oxalic cinci mililitri',
    );
  });
  it('skips empty pieces and trims', () => {
    expect(joinTranscript([' stupul 3 ', ''], '  ')).toBe('stupul 3');
  });
});

describe('recognitionResult', () => {
  it('text wins over any error', () => {
    expect(recognitionResult('am văzut matca', { code: 'no-speech', message: '' })).toEqual({
      ok: true,
      text: 'am văzut matca',
    });
  });
  it('silence is "nothing heard"', () => {
    expect(recognitionResult('', null)).toEqual({ ok: false, reason: 'nothing' });
    expect(recognitionResult('', { code: 'no-speech', message: '' })).toEqual({ ok: false, reason: 'nothing' });
  });
  it('maps permission and offline-model errors', () => {
    expect(recognitionResult('', { code: 'not-allowed', message: '' })).toMatchObject({ reason: 'denied' });
    expect(recognitionResult('', { code: 'network', message: 'x' })).toMatchObject({ reason: 'offline-model' });
  });
});

describe('isFatalRecognizerError', () => {
  it('restarts after pauses but not after permission problems', () => {
    expect(isFatalRecognizerError('no-speech')).toBe(false);
    expect(isFatalRecognizerError('speech-timeout')).toBe(false);
    expect(isFatalRecognizerError('not-allowed')).toBe(true);
    expect(isFatalRecognizerError('network')).toBe(true);
  });
});
