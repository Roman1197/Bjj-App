import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../src/api/client';
import { useMe } from '../../src/api/queries';
import { tokenStore, useSession } from '../../src/auth/session';
import { signOutOfProviders } from '../../src/auth/social';
import { colors, radius, spacing, TAP_TARGET } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const router = useRouter();
  const { data: me } = useMe();
  const setMe = useSession((s) => s.setMe);

  async function signOut() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    await tokenStore.clear();
    await signOutOfProviders();
    setMe(null);
    router.replace('/(auth)/sign-in');
  }

  /** Account deletion must be reachable in-app — an App Store requirement, not a nice-to-have. */
  function confirmDelete() {
    Alert.alert('Delete account', 'This permanently deletes your training history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api('/me', { method: 'DELETE' });
          await tokenStore.clear();
          await signOutOfProviders();
          setMe(null);
          router.replace('/(auth)/sign-in');
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.name}>{me?.profile.displayName ?? '—'}</Text>
      <Text style={styles.belt}>
        {me?.profile.belt} belt{me?.profile.stripes ? ` · ${me.profile.stripes} stripes` : ''}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Membership</Text>
        <Text style={styles.cardValue}>{me?.entitlement.tier ?? 'FREE'}</Text>
        {me?.entitlement.tier === 'FREE' && (
          <Pressable style={styles.upgrade} onPress={() => router.push('/paywall')}>
            <Text style={styles.upgradeText}>See plans</Text>
          </Pressable>
        )}
      </View>

      {/*
        Always shown: the Coach tab is hidden until you coach somewhere, so this is the only way
        in for someone about to start their first academy.
      */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Academies</Text>
        {me?.academies.map((academy) => (
          <Text key={academy.id} style={styles.cardValue}>
            {academy.name} · {academy.role.toLowerCase()}
          </Text>
        ))}
        <Pressable
          style={styles.secondary}
          onPress={() => router.push('/coach/create-academy')}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Create an academy</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => void signOut()}>
        <Text style={styles.link}>Sign out</Text>
      </Pressable>
      <Pressable onPress={confirmDelete}>
        <Text style={styles.danger}>Delete account</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
  name: { color: colors.text, fontSize: 24, fontWeight: '800' },
  belt: { color: colors.textMuted, marginTop: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  cardLabel: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase' },
  cardValue: { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: spacing.xs },
  upgrade: {
    backgroundColor: colors.gold,
    borderRadius: radius.sm,
    padding: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  secondaryText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  upgradeText: { color: '#10101A', fontWeight: '700' },
  link: { color: colors.accent, marginTop: spacing.xl, fontSize: 15 },
  danger: { color: colors.textMuted, marginTop: spacing.md, fontSize: 13 },
});
