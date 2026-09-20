import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AthleteAssignment } from '@bjj/shared';
import { dueLabel } from '../lib/time';
import { colors, radius, spacing, TAP_TARGET } from '../theme/tokens';

interface Props {
  assignment: AthleteAssignment;
  /** Omitted when the app has no screen for this content yet — the card stays inert. */
  onOpen?: () => void;
  onComplete: () => void;
  busy?: boolean;
}

/** The athlete's side of the coaching loop — what moves the coach's completion counts. */
export function AssignmentCard({ assignment, onOpen, onComplete, busy = false }: Props) {
  const due = dueLabel(assignment.dueAt);

  return (
    <View style={[styles.card, assignment.isOverdue && styles.cardOverdue]}>
      <Pressable
        style={styles.body}
        onPress={onOpen}
        disabled={onOpen === undefined}
        accessibilityRole={onOpen ? 'button' : 'summary'}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            {assignment.content.title}
          </Text>
          {due && <Text style={[styles.due, assignment.isOverdue && styles.overdue]}>{due}</Text>}
        </View>
        <Text style={styles.from}>
          {assignment.coach.displayName}
          {assignment.scope === 'academy' ? ' · whole gym' : ''}
        </Text>
        {assignment.message && (
          <Text style={styles.message} numberOfLines={2}>
            “{assignment.message}”
          </Text>
        )}
      </Pressable>

      <Pressable
        style={[styles.doneButton, busy && styles.doneButtonBusy]}
        disabled={busy}
        onPress={onComplete}
        accessibilityRole="button"
        accessibilityLabel={`Mark ${assignment.content.title} done`}
      >
        <Text style={styles.doneText}>{busy ? '…' : 'Done'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardOverdue: { borderColor: colors.accent },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1 },
  due: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  overdue: { color: colors.accent },
  from: { color: colors.textMuted, fontSize: 12 },
  message: { color: colors.text, fontSize: 13, fontStyle: 'italic', marginTop: 2 },
  doneButton: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    minHeight: TAP_TARGET,
    minWidth: 64,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonBusy: { opacity: 0.5 },
  doneText: { color: colors.success, fontWeight: '700', fontSize: 13 },
});
