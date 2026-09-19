import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAthleteDetail } from '../../../../src/api/queries';
import { Avatar } from '../../../../src/components/Avatar';
import { BeltChip } from '../../../../src/components/BeltChip';
import { EmptyState } from '../../../../src/components/EmptyState';
import { ProgressBar } from '../../../../src/components/ProgressBar';
import { dueLabel, shortDate, timeAgo } from '../../../../src/lib/time';
import { colors, radius, spacing } from '../../../../src/theme/tokens';

/** Everything a coach needs before walking over to talk to someone on the mat. */
export default function AthleteScreen() {
  const router = useRouter();
  const { academyId, athleteId } = useLocalSearchParams<{
    academyId: string;
    athleteId: string;
  }>();
  const { data, isLoading, isError, refetch } = useAthleteDetail(academyId, athleteId);

  if (isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load this athlete"
        body="They may have left the academy."
        action={{ label: 'Retry', onPress: () => void refetch() }}
      />
    );
  }

  const hours = Math.round(data.stats.totalMinutes / 60);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Avatar displayName={data.displayName} avatarUrl={data.avatarUrl} size={56} />
        <View style={styles.headerText}>
          <Text style={styles.name}>{data.displayName}</Text>
          <View style={styles.headerMeta}>
            <BeltChip belt={data.belt} stripes={data.stripes} />
            <Text style={styles.meta}>joined {timeAgo(data.joinedAt)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.statRow}>
        <Stat label="Last trained" value={timeAgo(data.stats.lastTrainedAt)} />
        <Stat label="Sessions 30d" value={String(data.stats.sessionsLast30Days)} />
        <Stat label="Total hours" value={String(hours)} />
      </View>

      <View style={styles.statRow}>
        <Stat
          label="Class attendance"
          value={
            data.attendance.classesHeld === 0
              ? '—'
              : `${Math.round(data.attendance.rate * 100)}%`
          }
        />
        <Stat
          label="Classes attended"
          value={`${data.attendance.attended}/${data.attendance.classesHeld}`}
        />
        <Stat label="Class streak" value={String(data.attendance.streak)} />
      </View>

      {data.attendance.excused > 0 && (
        <Text style={styles.excusedNote}>
          {data.attendance.excused} excused{' '}
          {data.attendance.excused === 1 ? 'class' : 'classes'} — not counted against their rate.
        </Text>
      )}

      <Pressable
        style={styles.assignButton}
        onPress={() => router.push(`/coach/assign?academyId=${academyId}&athleteId=${athleteId}`)}
      >
        <Text style={styles.assignButtonText}>Assign to {firstName(data.displayName)}</Text>
      </Pressable>

      <Section title="Assignments">
        {data.assignments.length === 0 ? (
          <Text style={styles.muted}>Nothing assigned yet.</Text>
        ) : (
          data.assignments.map((assignment) => (
            <View key={assignment.id} style={styles.assignmentRow}>
              <View style={styles.assignmentText}>
                <Text style={styles.assignmentTitle}>{assignment.title}</Text>
                {assignment.dueAt && (
                  <Text style={[styles.meta, assignment.isOverdue && styles.overdue]}>
                    {dueLabel(assignment.dueAt)}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.statusTag,
                  assignment.status === 'COMPLETED' && styles.statusDone,
                  assignment.isOverdue && styles.statusLate,
                ]}
              >
                {assignment.status.replace('_', ' ').toLowerCase()}
              </Text>
            </View>
          ))
        )}
      </Section>

      <Section title="Programs">
        {data.programs.length === 0 ? (
          <Text style={styles.muted}>Not enrolled in a program yet.</Text>
        ) : (
          data.programs.map((program) => (
            <View key={program.programId} style={styles.programRow}>
              <Text style={styles.programTitle}>{program.title}</Text>
              <ProgressBar
                completed={program.lessonsCompleted}
                total={program.lessonTotal}
                label={`${program.lessonsCompleted}/${program.lessonTotal}`}
              />
            </View>
          ))
        )}
      </Section>

      <Section title="Recent sessions">
        {data.recentSessions.length === 0 ? (
          <Text style={styles.muted}>No sessions logged yet.</Text>
        ) : (
          data.recentSessions.map((session) => (
            <View key={session.id} style={styles.sessionRow}>
              <Text style={styles.sessionDate}>{shortDate(session.date)}</Text>
              <Text style={styles.sessionMeta}>
                {session.minutes} min · {session.ruleset === 'NOGI' ? 'no-gi' : 'gi'}
                {session.rounds > 0 ? ` · ${session.rounds} rounds` : ''}
                {session.intensity ? ` · RPE ${session.intensity}` : ''}
              </Text>
            </View>
          ))
        )}
      </Section>
    </ScrollView>
  );
}

function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] ?? displayName;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, gap: spacing.xs },
  name: { color: colors.text, fontSize: 22, fontWeight: '800' },
  headerMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  meta: { color: colors.textMuted, fontSize: 12 },
  overdue: { color: colors.accent },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  statValue: { color: colors.text, fontSize: 16, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  excusedNote: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
  assignButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  assignButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  section: { marginTop: spacing.lg },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm },
  muted: { color: colors.textMuted, fontSize: 14 },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  assignmentText: { flex: 1, gap: 2 },
  assignmentTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  statusTag: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  statusDone: { color: colors.success },
  statusLate: { color: colors.accent },
  programRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  programTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sessionDate: { color: colors.text, fontSize: 13, fontWeight: '600', width: 56 },
  sessionMeta: { color: colors.textMuted, fontSize: 13, flex: 1 },
});
