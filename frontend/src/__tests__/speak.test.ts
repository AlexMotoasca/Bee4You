import { rankVoices, speakerOf } from '@/features/voice/speak';

jest.mock('expo-secure-store', () => ({}));
jest.mock('@/features/voice/onlineVoice', () => ({ ONLINE_VOICES: ['hannah'], speakOnline: jest.fn(), stopOnline: jest.fn() }));
jest.mock('expo-speech', () => ({ VoiceQuality: { Default: 'Default', Enhanced: 'Enhanced' } }));

const v = (identifier: string, language: string, quality: 'Default' | 'Enhanced') => ({
  identifier,
  language,
  quality: quality as never,
});

describe('speakerOf', () => {
  it('reads the speaker code from Google voice names', () => {
    expect(speakerOf('ro-ro-x-vfv-local')).toBe('vfv');
    expect(speakerOf('ro-ro-x-vfv-network')).toBe('vfv');
    expect(speakerOf('ro-RO-language')).toBe('default');
  });
});

describe('rankVoices', () => {
  it('merges the same speaker listed three times into one voice (on-device first)', () => {
    const ranked = rankVoices(
      [
        v('en-us-x-sfg-local', 'en-US', 'Enhanced'),
        v('ro-ro-x-vfv-network', 'ro-RO', 'Enhanced'),
        v('ro-ro-x-vfv-local', 'ro-RO', 'Enhanced'),
        v('ro-RO-language', 'ro_RO', 'Default'),
      ],
      'ro-RO',
    );
    expect(ranked.map((r) => r.id)).toEqual(['ro-ro-x-vfv-local']);
  });

  it('keeps distinct speakers apart', () => {
    const ranked = rankVoices(
      [v('ro-ro-x-vfv-local', 'ro-RO', 'Enhanced'), v('ro-ro-x-abc-local', 'ro-RO', 'Default')],
      'ro-RO',
    );
    expect(ranked.map((r) => r.speaker)).toEqual(['vfv', 'abc']);
  });

  it('falls back to the language alias when it is the only voice', () => {
    expect(rankVoices([v('ro-RO-language', 'ro_RO', 'Default')], 'ro-RO').map((r) => r.id)).toEqual(['ro-RO-language']);
  });

  it('returns nothing when the language is not installed', () => {
    expect(rankVoices([v('ro-ro-x-vfv-local', 'ro-RO', 'Enhanced')], 'de-DE')).toEqual([]);
  });
});
