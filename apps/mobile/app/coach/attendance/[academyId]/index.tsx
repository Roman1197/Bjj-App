import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ClassSessionSummary, Ruleset, TimetableOccurrence } from '@bjj/shared';
import {
  useClasses,
  useCreateClass,
  useDeleteClass,
  useOpenTimetableClass,
  useTimetable,
  useTimetableDay,
} from '../../../../src/api/queries';
import { EmptyState } from '../../../../src/components/EmptyState';
import { ProgressBar } from '../../../../src/components/ProgressBar';
import { shortDate, timeAgo } from '../../../../src/lib/time';
import { formatMinute } from '../../../../src/lib/timetable';
import { colors, radius, spacing, TAP_TARGET } from '../../../../src/theme/tokens';

const START_OPTIONS: Array<{ ruleset: Ruleset; label: string }> = [
  { ruleset: 'GI', label: 'Gi' },
  { ruleset: 'NOGI', label: 'No-gi' },
  { ruleset: 'BOTH', label: 'Open mat' },
];

/**
 * Today's timetable on top, then classes held, newest first. Both actions land on the register
 * in one tap, because a coach opens this standing on the mat with the room in front of them:
 * a timetabled class opens its own register, and "Start a class now" covers anything else.
 */
export default function ClassListScreen() {
  const router = useRouter();
  const { academyId } = useLocalSearchParams<{ academyId: string }>();
  const classes = useClasses(academyId);
  const createClass = useCreateClass(academyId);
  const deleteClass = useDeleteClass(academyId);
  const timetable = useTimetable(academyId);
  const hasZone = Boolean(timetable.data?.timezone);
  const today = useTimetableDay(academyId, hasZone);
  const openClass = useOpenTimetableClass(academyId);

  function openRegister(occurrence: TimetableOccurrence) {
    if (occurrence.classId) {
      router.push(`/coach/attendance/${academyId}/${occurrence.classId}`);
      return;
    }
    openClass.mutate(occurrence.slot.id, {
      onSuccess: (opened) => router.push(`/coach/attendance/${academyId}/${opened.id}`),
      onError: () => Alert.alert('Could not open the register', 'Please try again in a moment.'),
    });
  }

  function startClass(ruleset: Ruleset) {
    createClass.mutate(
      { ruleset, durationMinutes: 60 },
      {
        onSuccess: (created) => router.push(`/coach/attendance/${academyId}/${created.id}`),
        onError: () => Alert.alert('Could not start class', 'Please try again in a moment.'),
      },
    );
  }

  function confirmDelete(session: ClassSessionSummary) {
    Alert.alert('Delete this class?', `${session.title} · ${shortDate(session.startsAt)}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteClass.mutate(session.id),
      },
    ]);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.todayBlock}>
        <View style={styles.todayHeader}>
          <Text style={styles.startLabel}>Today</Text>
          <Pressable
            onPress={() => router.push(`/coach/timetable/${academyId}`)}
            hitSlop={12}
            accessibilityRole="link"
          >
            <Text style={styles.link}>
              {timetable.data?.slots.length ? 'Edit timetable' : 'Set up a timetable'}
            </Text>
          </Pressable>
        </View>
        {(today.data?.classes ?? []).map((occurrence) => (
          <Pressable
            key={occurrence.slot.id}
            style={[styles.todayRow, openClass.isPending && styles.disabled]}
            disabled={openClass.isPending}
            onPress={() => openRegister(occurrence)}
            accessibilityRole="button"
          >
            <Text style={styles.todayTime}>{formatMinute(occurrence.slot.startMinute)}</Text>
            <Text style={styles.todayTitle} numberOfLines={1}>
              {occurrence.slot.title}
            </Text>
            <Text style={occurrence.classId ? styles.todayTaken : styles.todayAction}>
              {occurrence.classId ? `${occurrence.attended} in` : 'Take register'}
            </Text>
          </Pressable>
        ))}
        {hasZone && today.data && today.data.classes.length === 0 && (
          <Text style={styles.todayEmpty}>Nothing on the timetable today.</Text>
        )}
      </View>

      <View style={styles.startBlock}>
        <Text style={styles.startLabel}>Start a class now</Text>
        <View style={styles.startRow}>
          {START_OPTIONS.map((option) => (
            <Pressable
              key={option.ruleset}
              style={[styles.startButton, createClass.isPending && styles.disabled]}
              disabled={createClass.isPending}
              onPress={() => startClass(option.ruleset)}
            >
              <Text style={styles.startButtonText}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {classes.isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        <FlatList
          data={classes.data ?? []}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          refreshing={classes.isFetching}
          onRefresh={() => void classes.refetch()}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/coach/attendance/${academyId}/${item.id}`)}
              onLongPress={() => confirmDelete(item)}
              accessibilityRole="button"
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.cardWhen}>
                  {shortDate(item.startsAt)} · {timeAgo(item.startsAt)}
                </Text>
              </View>

              <ProgressBar
                completed={item.attended}
                total={item.rosterSize}
                label={`${item.attended} in`}
              />

              {item.unmarked > 0 && (
                <Text style={styles.incomplete}>
                  {item.unmarked} {item.unmarked === 1 ? 'athlete' : 'athletes'} not marked
                </Text>
              )}
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No classes yet"
              body="Start a class above to take your first register. Long-press a class later to delete it."
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  todayBlock: { paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.sm },
  todayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { color: colors.text, fontSize: 13, fontWeight: '600' },
  todayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: TAP_TARGET,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  todayTime: { color: colors.text, fontWeight: '700', fontVariant: ['tabular-nums'] },
  todayTitle: { color: colors.text, flex: 1, fontSize: 14 },
  todayAction: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  todayTaken: { color: colors.success, fontWeight: '700', fontSize: 13 },
  todayEmpty: { color: colors.textMuted, fontSize: 13 },
  startBlock: { padding: spacing.md, gap: spacing.sm },
  startLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  startRow: { flexDirection: 'row', gap: spacing.sm },
  startButton: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  startButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
  loader: { marginTop: spacing.xl },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: '700', flex: 1 },
  cardWhen: { color: colors.textMuted, fontSize: 12 },
  incomplete: { color: colors.gold, fontSize: 11, fontWeight: '600' },
});
