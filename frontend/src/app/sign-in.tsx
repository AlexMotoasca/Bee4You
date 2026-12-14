import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { BigButton, Card, ErrorText, Field, Muted, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useI18n } from '@/i18n';
import { colors, font, radius, shadow, space } from '@/theme/tokens';

export default function SignInScreen() {
  const { t } = useI18n();
  const { signIn, signUp, enterDevOfflineMode } = useAuth();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setInfo(null);
    if (!email.includes('@') || password.length < 6) {
      setError(t.auth.missingFields);
      return;
    }
    setBusy(true);
    try {
      const failure =
        mode === 'signIn' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
      if (failure) setError(failure);
      else if (mode === 'signUp') setInfo(t.auth.checkEmail);
      // On success the root layout switches to the app automatically.
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={styles.hero}>
          {/* Swap this placeholder badge with <Image source={...} /> when your logo is ready */}
          <View style={styles.logoMark}>
            <Text style={styles.logoGlyph}>⬡</Text>
          </View>
          <Text style={styles.brand}>{t.appName}</Text>
          <Text style={styles.tagline}>{t.auth.title}</Text>
        </View>

        <Card>
          <Text style={styles.cardTitle}>
            {mode === 'signIn' ? t.auth.signIn : t.auth.signUp}
          </Text>
          <Field
            label={t.auth.email}
            placeholder="name@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <Field
            label={t.auth.password}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
            onSubmitEditing={submit}
          />
          {error ? <ErrorText>{error}</ErrorText> : null}
          {info ? (
            <View style={styles.infoBox}>
              <Muted>{info}</Muted>
            </View>
          ) : null}
          <BigButton
            label={mode === 'signIn' ? t.auth.signIn : t.auth.signUp}
            onPress={submit}
            busy={busy}
          />
        </Card>

        <BigButton
          variant="secondary"
          label={mode === 'signIn' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
          onPress={() => {
            setError(null);
            setInfo(null);
            setMode(mode === 'signIn' ? 'signUp' : 'signIn');
          }}
        />
        {__DEV__ ? (
          <BigButton
            variant="secondary"
            label={t.auth.devOffline}
            onPress={enterDevOfflineMode}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    alignItems: 'center',
    marginTop: space.xxl,
    marginBottom: space.md,
    gap: space.xs,
  },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    ...shadow,
  },
  logoGlyph: {
    fontSize: 36,
    color: colors.primaryPressed,
  },
  brand: {
    fontSize: font.huge,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: font.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  cardTitle: {
    fontSize: font.large,
    fontWeight: '700',
    color: colors.text,
    marginBottom: space.xs,
  },
  infoBox: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: space.md,
  },
});
