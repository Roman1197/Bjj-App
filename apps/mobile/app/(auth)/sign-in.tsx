import * as AppleAuthentication from 'expo-apple-authentication';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AuthTokens, MeResponse } from '@bjj/shared';
import { api } from '../../src/api/client';
import { tokenStore, useSession } from '../../src/auth/session';
import {
  isAppleAvailable,
  isGoogleAvailable,
  signInWithApple,
  signInWithGoogle,
  type SocialResult,
} from '../../src/auth/social';
import { identify } from '../../src/billing/purchases';
import { colors, radius, spacing, TAP_TARGET } from '../../src/theme/tokens';

export default function SignInScreen() {
  const router = useRouter();
  const setMe = useSession((s) => s.setMe);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [apple, setApple] = useState(false);
  const google = isGoogleAvailable();

  useEffect(() => {
    let live = true;
    isAppleAvailable()
      .then((ok) => live && setApple(ok))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  /** Every way in ends the same: store the tokens, load the account, open the app. */
  async function run(getTokens: () => Promise<AuthTokens | null>) {
    setBusy(true);
    setError(null);
    try {
      const tokens = await getTokens();
      if (!tokens) return; // backed out of the provider's sheet: not an error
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

  function submit(path: '/auth/login' | '/auth/register') {
    return run(() =>
      api<AuthTokens>(path, {
        method: 'POST',
        body:
          path === '/auth/register'
            ? { email, password, displayName: email.split('@')[0] ?? 'Grappler' }
            : { email, password },
      }),
    );
  }

  function social(signIn: () => Promise<SocialResult>) {
    return run(async () => {
      const body = await signIn();
      return body ? api<AuthTokens>('/auth/social', { method: 'POST', body }) : null;
    });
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

      {(apple || google) && (
        <View style={styles.divider}>
          <View style={styles.rule} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.rule} />
        </View>
      )}

      {/*
        Apple's own button, not a lookalike: App Review requires it, and requires Apple to be
        offered at all once Google is. The API checks the token and its nonce server-side.
      */}
      {apple && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={radius.md}
          style={[styles.provider, busy && styles.disabled]}
          onPress={() => {
            if (!busy) void social(signInWithApple);
          }}
        />
      )}
      {google && (
        <Pressable
          style={[styles.provider, styles.google, busy && styles.disabled]}
          disabled={busy}
          accessibilityRole="button"
          onPress={() => void social(signInWithGoogle)}
        >
          <Text style={styles.googleG}>G</Text>
          <Text style={styles.googleText}>Continue with Google</Text>
        </Pressable>
      )}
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
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { color: colors.textMuted, marginHorizontal: spacing.md },
  provider: { height: 50, minHeight: TAP_TARGET, marginBottom: spacing.sm },
  google: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: radius.md,
  },
  googleG: { color: '#4285F4', fontWeight: '800', fontSize: 18, marginRight: spacing.sm },
  googleText: { color: '#1F1F1F', fontWeight: '600', fontSize: 16 },
});
