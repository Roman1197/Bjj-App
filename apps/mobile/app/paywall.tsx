import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../src/api/queries';
import { listPackages, purchase, restore } from '../src/billing/purchases';
import { colors, radius, spacing } from '../src/theme/tokens';

/**
 * Store rules require a visible restore-purchases path and clear pricing/renewal terms.
 * Packages come from RevenueCat so prices are localized by the store, not hardcoded here.
 */
export default function PaywallScreen() {
  const router = useRouter();
  const client = useQueryClient();
  const [packages, setPackages] = useState<PurchasesPackage[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listPackages()
      .then(setPackages)
      .catch(() => setPackages([]));
  }, []);

  async function run(action: () => Promise<{ unlocked: boolean }>) {
    setBusy(true);
    try {
      const { unlocked } = await action();
      await client.invalidateQueries({ queryKey: queryKeys.me });
      await client.invalidateQueries({ queryKey: queryKeys.entitlements });
      if (unlocked) router.back();
      else Alert.alert('Nothing to unlock', 'We could not find an active subscription.');
    } catch (error) {
      // A user-cancelled purchase is not an error worth alarming them about.
      const cancelled = (error as { userCancelled?: boolean }).userCancelled;
      if (!cancelled) Alert.alert('Purchase failed', 'Please try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.headline}>Train like you have a private coach</Text>

      {[
        'Every technique, sweep, pass and escape — fully tagged and searchable',
        'Structured programs from black belt coaches',
        'Offline downloads for the mat',
        'Elite: two weeks early access to every new drop',
      ].map((line) => (
        <Text key={line} style={styles.bullet}>
          ✓ {line}
        </Text>
      ))}

      {packages === null ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        packages.map((pkg) => (
          <Pressable
            key={pkg.identifier}
            style={[styles.option, busy && styles.optionDisabled]}
            disabled={busy}
            onPress={() => void run(() => purchase(pkg))}
          >
            <Text style={styles.optionTitle}>{pkg.product.title}</Text>
            <Text style={styles.optionPrice}>{pkg.product.priceString}</Text>
          </Pressable>
        ))
      )}

      <Pressable disabled={busy} onPress={() => void run(restore)}>
        <Text style={styles.restore}>Restore purchases</Text>
      </Pressable>

      <Text style={styles.legal}>
        Subscriptions renew automatically until cancelled. Manage or cancel any time in your
        App Store or Google Play account settings.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.sm },
  headline: { color: colors.text, fontSize: 24, fontWeight: '800', marginBottom: spacing.md },
  bullet: { color: colors.textMuted, fontSize: 15, lineHeight: 24 },
  loader: { marginVertical: spacing.lg },
  option: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionDisabled: { opacity: 0.5 },
  optionTitle: { color: colors.text, fontWeight: '600', fontSize: 15 },
  optionPrice: { color: colors.gold, fontWeight: '700', fontSize: 15 },
  restore: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
  legal: { color: colors.textMuted, fontSize: 11, marginTop: spacing.md, lineHeight: 16 },
});
