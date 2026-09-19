import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CoachAssignmentQuery } from '@bjj/shared';
import { useCoachAssignments } from '../../../src/api/queries';
import { EmptyState } from '../../../src/components/EmptyState';
import { ProgressBar } from '../../../src/components/ProgressBar';
import { Segmented } from '../../../src/components/Segmented';
import { dueLabel, timeAgo } from '../../../src/lib/time';
import { colors, radius, spacing } from '../../../src/theme/tokens';

const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'completed', label: 'Done' },
  { value: 'all', label: 'All' },
] as const satisfies ReadonlyArray<{ value: CoachAssignmentQuery['status']; label: string }>;

export default function CoachAssignmentsScreen() {
  const router = useRouter();
  const { academyId } = useLocalSearchParams<{ academyId: string }>();
  const [status, setStatus] = useState<CoachAssignmentQuery['status']>('open');
  const assignments = useCoachAssignments(academyId, status);

  return (
    <View style={styles.screen}>
      <View style={styles.controls}>
        <Segmented options={FILTERS} value={status} onChange={setStatus} />
      </View>

      {assignments.isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        <FlatList
          data={assignments.data ?? []}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          refreshing={assignments.isFetching}
          onRefresh={() => void assignments.refetch()}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.content.title}
                </Text>
                {item.dueAt && (
                  <Text style={[styles.due, item.isOverdue && styles.overdue]}>
                    {dueLabel(item.dueAt)}
                  </Text>
                )}
              </View>

              <Text style={styles.target}>
                {item.target.kind === 'academy'
                  ? `Whole gym · ${item.target.name}`
                  : item.target.displayName}
                {' · set '}
                {timeAgo(item.createdAt)}
              </Text>

              {item.message && (
                <Text style={styles.message} numberOfLines={2}>
                  “{item.message}”
                </Text>
              )}

              {/* A one-person assignment needs no bar — 0/1 tells a coach nothing. */}
              {item.target.kind === 'academy' ? (
                <ProgressBar
                  completed={item.completion.completed}
                  total={item.completion.total}
                  label={`${item.completion.completed}/${item.completion.total} done`}
                />
              ) : (
                <Text
                  style={[
                    styles.singleStatus,
                    item.completion.completed > 0 && styles.singleStatusDone,
                  ]}
                >
                  {item.completion.completed > 0 ? 'Completed' : 'Not done yet'}
                </Text>
              )}
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              title={status === 'completed' ? 'Nothing finished yet' : 'No assignments'}
              body={
                status === 'completed'
                  ? 'Completed assignments will collect here.'
                  : 'Set a technique or a program for one athlete or the whole gym.'
              }
              action={
                status === 'completed'
                  ? undefined
                  : {
                      label: 'Set an assignment',
                      onPress: () => router.push(`/coach/assign?academyId=${academyId}`),
                    }
              }
            />
          }
        />
      )}

      <Pressable
        style={styles.fab}
        onPress={() => router.push(`/coach/assign?academyId=${academyId}`)}
        accessibilityRole="button"
        accessibilityLabel="Set an assignment"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  controls: { padding: spacing.md },
  loader: { marginTop: spacing.xl },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl * 2 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { color: colors.text, fontSize: 15, fontWeight: '700', flex: 1 },
  due: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  overdue: { color: colors.accent },
  target: { color: colors.textMuted, fontSize: 12 },
  message: { color: colors.text, fontSize: 13, fontStyle: 'italic' },
  singleStatus: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  singleStatusDone: { color: colors.success },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { color: '#fff', fontSize: 30, fontWeight: '300', marginTop: -4 },
});
