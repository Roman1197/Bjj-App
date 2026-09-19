import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  useAthleteAssignments,
  useLogSession,
  useTrainingStats,
  useUpdateAssignmentStatus,
} from '../../src/api/queries';
import { AssignmentCard } from '../../src/components/AssignmentCard';
import { colors, radius, spacing } from '../../src/theme/tokens';

/** The daily-return screen: log a session in three taps, see the streak grow. */
export default function TrainScreen() {
  const router = useRouter();
  const { data: stats } = useTrainingStats();
  const { data: assignments } = useAthleteAssignments();
  const updateStatus = useUpdateAssignmentStatus();
  const logSession = useLogSession();
  const [minutes, setMinutes] = useState('60');
  const [rounds, setRounds] = useState('5');
  const [ruleset, setRuleset] = useState<'GI' | 'NOGI'>('GI');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.statRow}>
        <Stat label="Week streak" value={stats?.currentStreakWeeks ?? 0} />
        <Stat label="This week" value={stats?.sessionsThisWeek ?? 0} />
        <Stat label="Total hours" value={Math.round((stats?.totalMinutes ?? 0) / 60)} />
      </View>

      {(assignments?.length ?? 0) > 0 && (
        <>
          <Text style={styles.sectionTitle}>From your coach</Text>
          {assignments?.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              busy={updateStatus.isPending && updateStatus.variables?.assignmentId === assignment.id}
              // No program detail screen yet, so only technique assignments open.
              onOpen={
                assignment.content.kind === 'technique'
                  ? () => router.push(`/technique/${assignment.content.slug}`)
                  : undefined
              }
              onComplete={() =>
                updateStatus.mutate({ assignmentId: assignment.id, status: 'COMPLETED' })
              }
            />
          ))}
        </>
      )}

      <Text style={styles.sectionTitle}>Log today's session</Text>

      <View style={styles.toggleRow}>
        {(['GI', 'NOGI'] as const).map((option) => (
          <Pressable
            key={option}
            onPress={() => setRuleset(option)}
            style={[styles.toggle, ruleset === option && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, ruleset === option && styles.toggleTextActive]}>
              {option === 'GI' ? 'Gi' : 'No-gi'}
            </Text>
          </Pressable>
        ))}
      </View>

      <Field label="Minutes" value={minutes} onChange={setMinutes} />
      <Field label="Rolling rounds" value={rounds} onChange={setRounds} />

      <Pressable
        style={[styles.submit, logSession.isPending && styles.submitDisabled]}
        disabled={logSession.isPending}
        onPress={() =>
          logSession.mutate({
            date: new Date().toISOString(),
            minutes: Number(minutes) || 60,
            rounds: Number(rounds) || 0,
            ruleset,
            entries: [],
          })
        }
      >
        <Text style={styles.submitText}>
          {logSession.isPending ? 'Saving…' : 'Log session'}
        </Text>
      </Pressable>

      {stats && stats.mostDrilled.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Most drilled</Text>
          {stats.mostDrilled.map((item) => (
            <Text key={item.techniqueId} style={styles.drilled}>
              {item.name} — {item.count}×
            </Text>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, gap: spacing.sm },
  statRow: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2, textAlign: 'center' },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: spacing.lg,
  },
  toggleRow: { flexDirection: 'row', gap: spacing.sm },
  toggle: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  toggleText: { color: colors.textMuted, fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  field: { marginTop: spacing.sm },
  fieldLabel: { color: colors.textMuted, fontSize: 13, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  submit: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  drilled: { color: colors.textMuted, lineHeight: 22 },
});
