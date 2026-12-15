import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Choice, Muted } from '@/components/ui';
import { format, useI18n } from '@/i18n';

import { ONLINE_VOICES, type OnlineVoice } from './onlineVoice';
import {
  ENGINES,
  listVoices,
  PACES,
  saveVoicePrefs,
  speak,
  stopSpeaking,
  TONES,
  type VoiceOption,
  type VoicePrefs,
  voicePrefs,
} from './speak';

/**
 * The assistant's voice: speaker (only if the phone really has several), tone and speed.
 * Every change plays a sample so the difference can be heard.
 */
export function VoiceChooser() {
  const { t, locale } = useI18n();
  const [voices, setVoices] = useState<VoiceOption[] | null>(null);
  const [prefs, setPrefs] = useState<VoicePrefs | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [list, p] = await Promise.all([listVoices(locale), voicePrefs(locale)]);
      if (!alive) return;
      setVoices(list);
      setPrefs(p);
    })();
    return () => {
      alive = false;
      stopSpeaking();
    };
  }, [locale]);

  if (voices === null || prefs === null) return null;

  async function change(next: VoicePrefs) {
    setPrefs(next);
    await saveVoicePrefs(locale, next);
    stopSpeaking();
    await speak(t.settings.ttsSample, locale, next);
  }

  return (
    <View style={styles.wrap}>
      <Choice
        label={t.settings.ttsEngine}
        value={prefs.engine}
        onChange={(engine) => void change({ ...prefs, engine })}
        options={ENGINES.map((e) => ({ value: e, label: t.settings.ttsEngines[e] }))}
      />
      {prefs.engine === 'online' ? (
        <>
          <Muted>{t.settings.ttsOnlineHelp}</Muted>
          <Choice
            label={t.settings.ttsOnlineVoice}
            value={prefs.onlineVoice}
            onChange={(onlineVoice) => void change({ ...prefs, onlineVoice })}
            options={ONLINE_VOICES.map((v) => ({ value: v, label: ONLINE_LABELS[v] }))}
          />
        </>
      ) : voices.length === 0 ? (
        <Muted>{t.settings.ttsNone}</Muted>
      ) : (
        <PhoneVoice voices={voices} prefs={prefs} onChange={(next) => void change(next)} />
      )}
    </View>
  );
}

const ONLINE_LABELS: Record<OnlineVoice, string> = {
  hannah: 'Hannah ♀',
  diana: 'Diana ♀',
  autumn: 'Autumn ♀',
  troy: 'Troy ♂',
  daniel: 'Daniel ♂',
  austin: 'Austin ♂',
};

/** Phone voice: speaker (only if there are several), tone and speed. */
function PhoneVoice({
  voices,
  prefs,
  onChange: change,
}: {
  voices: VoiceOption[];
  prefs: VoicePrefs;
  onChange: (next: VoicePrefs) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Muted>{voices.length === 1 ? t.settings.ttsOneVoice : t.settings.ttsHelp}</Muted>
      {voices.length > 1 ? (
        <Choice
          label={t.settings.ttsVoices}
          value={prefs.voice ?? ''}
          onChange={(voice) => change({ ...prefs, voice })}
          options={voices.slice(0, 6).map((v, i) => ({
            value: v.id,
            label: `${format(t.settings.ttsVoice, { n: i + 1 })}${v.quality === 'Enhanced' ? ' ✨' : ''}${v.network ? ' 🌐' : ''}`,
          }))}
        />
      ) : null}
      <Choice
        label={t.settings.ttsTone}
        value={prefs.tone}
        onChange={(tone) => change({ ...prefs, tone })}
        options={TONES.map((x) => ({ value: x, label: t.settings.ttsTones[x] }))}
      />
      <Choice
        label={t.settings.ttsPace}
        value={prefs.pace}
        onChange={(pace) => change({ ...prefs, pace })}
        options={PACES.map((x) => ({ value: x, label: t.settings.ttsPaces[x] }))}
      />
    </>
  );
}

const styles = StyleSheet.create({ wrap: { gap: 12 } });
