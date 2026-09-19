import { StyleSheet, Text, View } from 'react-native';
import type { AccessTier } from '@bjj/shared';
import { colors, radius, spacing } from '../theme/tokens';

interface Props {
  tier: AccessTier;
  unlocksAt: string | null;
}

/**
 * The conversion surface. A locked item is never hidden — it shows what unlocks it, and
 * when, which converts far better than an empty list or a generic padlock.
 */
export function LockBadge({ tier, unlocksAt }: Props) {
  if (unlocksAt) {
    const days = Math.max(
      1,
      Math.ceil((new Date(unlocksAt).getTime() - Date.now()) / 86_400_000),
    );
    return (
      <View style={[styles.badge, { backgroundColor: colors.gold }]}>
        <Text style={styles.badgeText}>
          {days === 1 ? 'Unlocks tomorrow' : `Unlocks in ${days} days`}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.badge, { backgroundColor: tier === 'ELITE' ? colors.gold : colors.accent }]}>
      <Text style={styles.badgeText}>{tier}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  badgeText: { color: '#10101A', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
});
