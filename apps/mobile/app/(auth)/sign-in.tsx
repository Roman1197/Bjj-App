import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AuthTokens, MeResponse } from '@bjj/shared';
import { api } from '../../src/api/client';
import { tokenStore, useSession } from '../../src/auth/session';
import { identify } from '../../src/billing/purchases';
import { colors, radius, spacing } from '../../src/theme/tokens';

export default function SignInScreen() {
  const router = useRouter();
  const setMe = useSession((s) => s.setMe);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(path: '/auth/login' | '/auth/register') {
    setBusy(true);
    setError(null);
    try {
      const tokens = await api<AuthTokens>(path, {
        method: 'POST',
        body:
          path === '/auth/register'
            ? { email, password, displayName: email.split('@')[0] ?? 'Grappler' }
            : { email, password },
      });
      await tokenStore.write(tokens);
      const me = await api<MeResponse>('/me');
      setMe(me);
      // Attach purchases to the real user id so a later restore finds them.
      await identify(me.id).catch(() => undefined);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Welcome back</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor={colors.textMuted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        style={[styles.primary, busy && styles.disabled]}
        disabled={busy}
        onPress={() => void submit('/auth/login')}
      >
        <Text style={styles.primaryText}>Sign in</Text>
      </Pressable>
      <Pressable disabled={busy} onPress={() => void submit('/auth/register')}>
        <Text style={styles.link}>Create an account</Text>
      </Pressable>

      {/*
        Sign in with Apple goes here (expo-apple-authentication). Apple requires it as an
        option once you offer any other third-party sign-in on iOS — POST the identity token
        to /auth/social, which verifies it against Apple's JWKS server-side.
      */}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: spacing.lg },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  error: { color: colors.accent, marginBottom: spacing.sm },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.6 },
  link: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
});
