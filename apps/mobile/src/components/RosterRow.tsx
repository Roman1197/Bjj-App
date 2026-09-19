import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RosterEntry } from '@bjj/shared';
import { timeAgo } from '../lib/time';
import { colors, radius, spacing } from '../theme/tokens';
import { Avatar } from './Avatar';
import { BeltChip } from './BeltChip';

interface Props {
  entry: RosterEntry;
  onPress: () => void;
}

/** Fourteen days without a session is the line where a coach should reach out. */
const QUIET_AFTER_DAYS = 14;

export function RosterRow({ entry, onPress }: Props) {
  const quiet = isQuiet(entry.lastTrainedAt);

  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Avatar displayName={entry.displayName} avatarUrl={entry.avatarUrl} />

      <View style={styles.middle}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {entry.displayName}
          </Text>
          {entry.role !== 'ATHLETE' && <Text style={styles.roleTag}>{entry.role}</Text>}
        </View>
        <View style={styles.metaRow}>
          <BeltChip belt={entry.belt} stripes={entry.stripes} />
          <Text style={[styles.meta, quiet && styles.metaQuiet]}>
            {entry.lastTrainedAt === null
              ? 'never trained'
              : `trained ${timeAgo(entry.lastTrainedAt)}`}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={styles.sessions}>{entry.sessionsLast30Days}</Text>
        <Text style={styles.sessionsLabel}>30d</Text>
        {entry.openAssignments > 0 && (
          <Text style={styles.openBadge}>{entry.openAssignments} open</Text>
        )}
      </View>
    </Pressable>
  );
}

function isQuiet(lastTrainedAt: string | null): boolean {
  if (lastTrainedAt === null) return true;
  return (Date.now() - new Date(lastTrainedAt).getTime()) / 86_400_000 > QUIET_AFTER_DAYS;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  middle: { flex: 1, gap: spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { color: colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  roleTag: { color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  meta: { color: colors.textMuted, fontSize: 12 },
  metaQuiet: { color: colors.accent },
  right: { alignItems: 'flex-end', minWidth: 52 },
  sessions: { color: colors.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sessionsLabel: { color: colors.textMuted, fontSize: 10, marginTop: -2 },
  openBadge: { color: colors.gold, fontSize: 10, fontWeight: '700', marginTop: spacing.xs },
});
