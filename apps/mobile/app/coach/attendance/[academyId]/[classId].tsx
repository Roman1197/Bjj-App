import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { AttendanceRow, AttendanceStatus } from '@bjj/shared';
import { useClassAttendance, useMarkAttendance } from '../../../../src/api/queries';
import { Avatar } from '../../../../src/components/Avatar';
import { BeltChip } from '../../../../src/components/BeltChip';
import { EmptyState } from '../../../../src/components/EmptyState';
import { shortDate } from '../../../../src/lib/time';
import { colors, radius, spacing } from '../../../../src/theme/tokens';

/** Local edits, keyed by athlete. undefined = untouched; null = explicitly cleared. */
type Edits = Record<string, AttendanceStatus | null>;

export default function RegisterScreen() {
  const { academyId, classId } = useLocalSearchParams<{ academyId: string; classId: string }>();
  const { data, isLoading, isError, refetch } = useClassAttendance(academyId, classId);
  const mark = useMarkAttendance(academyId, classId);

  const [edits, setEdits] = useState<Edits>({});

  // Kept in a ref so the unmount flush does not need to be rebuilt on every tap.
  const editsRef = useRef<Edits>({});
  editsRef.current = edits;

  const rows = data?.rows ?? [];

  /** Server status overlaid with local edits — what the row should show right now. */
  const statusOf = useCallback(
    (row: AttendanceRow): AttendanceStatus | null =>
      row.userId in edits ? (edits[row.userId] ?? null) : row.status,
    [edits],
  );

  const pending = useMemo(
    () =>
      rows.flatMap((row) => {
        if (!(row.userId in edits)) return [];
        const next = edits[row.userId] ?? null;
        // Tapping back to the saved value is not a change.
        if (next === row.status) return [];
        return [{ userId: row.userId, status: next }];
      }),
    [rows, edits],
  );

  const save = useCallback(
    (entries: Array<{ userId: string; status: AttendanceStatus | null }>) => {
      if (entries.length === 0) return;
      mark.mutate({ entries }, { onSuccess: () => setEdits({}) });
    },
    [mark],
  );

  // Safety net: a coach who hits back mid-register must not lose the room.
  useEffect(() => {
    const currentRows = rows;
    return () => {
      const unsaved = currentRows.flatMap((row) => {
        if (!(row.userId in editsRef.current)) return [];
        const next = editsRef.current[row.userId] ?? null;
        return next === row.status ? [] : [{ userId: row.userId, status: next }];
      });
      if (unsaved.length > 0) mark.mutate({ entries: unsaved });
    };
    // Only re-arm when the underlying roster changes, not on every tap.
  }, [rows, mark]);

  if (isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load the register"
        body="Check your connection and try again."
        action={{ label: 'Retry', onPress: () => void refetch() }}
      />
    );
  }

  const presentCount = rows.filter((row) => {
    const status = statusOf(row);
    return status === 'PRESENT' || status === 'LATE';
  }).length;

  /** Tap = the 95% action. Long-press opens late / absent / excused. */
  function toggle(row: AttendanceRow) {
    const current = statusOf(row);
    const next: AttendanceStatus | null =
      current === 'PRESENT' || current === 'LATE' ? null : 'PRESENT';
    setEdits((prev) => ({ ...prev, [row.userId]: next }));
  }

  function openStatusMenu(row: AttendanceRow) {
    Alert.alert(row.displayName, 'Set attendance', [
      { text: 'Present', onPress: () => setEdits((p) => ({ ...p, [row.userId]: 'PRESENT' })) },
      { text: 'Late', onPress: () => setEdits((p) => ({ ...p, [row.userId]: 'LATE' })) },
      { text: 'Absent', onPress: () => setEdits((p) => ({ ...p, [row.userId]: 'ABSENT' })) },
      {
        // Excused removes the class from this athlete's rate rather than counting against them.
        text: 'Excused',
        onPress: () => setEdits((p) => ({ ...p, [row.userId]: 'EXCUSED' })),
      },
      { text: 'Not marked', onPress: () => setEdits((p) => ({ ...p, [row.userId]: null })) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function markAllPresent() {
    // Most of the room turned up; ticking everyone then untapping a few is far fewer taps.
    setEdits(Object.fromEntries(rows.map((row) => [row.userId, 'PRESENT' as AttendanceStatus])));
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>{data.session.title}</Text>
        <Text style={styles.when}>
          {shortDate(data.session.startsAt)} ·{' '}
          {data.session.ruleset === 'NOGI'
            ? 'no-gi'
            : data.session.ruleset === 'GI'
              ? 'gi'
              : 'open mat'}
        </Text>
        <Text style={styles.count}>
          {presentCount} of {rows.length} on the mat
        </Text>

        <Pressable style={styles.allButton} onPress={markAllPresent}>
          <Text style={styles.allButtonText}>Mark everyone present</Text>
        </Pressable>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.userId}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const status = statusOf(item);
          const isIn = status === 'PRESENT' || status === 'LATE';

          return (
            <Pressable
              style={[styles.row, isIn && styles.rowIn, status === 'ABSENT' && styles.rowOut]}
              onPress={() => toggle(item)}
              onLongPress={() => openStatusMenu(item)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isIn }}
              accessibilityLabel={`${item.displayName}, ${status ?? 'not marked'}`}
            >
              <Avatar displayName={item.displayName} avatarUrl={item.avatarUrl} size={36} />

              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.displayName}
                </Text>
                <View style={styles.rowMeta}>
                  <BeltChip belt={item.belt} stripes={item.stripes} />
                  {item.recentTotal > 0 && (
                    <Text style={styles.form}>
                      {item.recentAttended}/{item.recentTotal} recent
                    </Text>
                  )}
                </View>
              </View>

              <Text style={[styles.mark, isIn && styles.markIn]}>{markLabel(status)}</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="No athletes yet"
            body="Share your invite code so students can join, then take the register."
          />
        }
      />

      <View style={styles.footer}>
        <Pressable
          style={[styles.save, (pending.length === 0 || mark.isPending) && styles.saveDisabled]}
          disabled={pending.length === 0 || mark.isPending}
          onPress={() => save(pending)}
        >
          <Text style={styles.saveText}>
            {mark.isPending
              ? 'Saving…'
              : pending.length === 0
                ? 'Saved'
                : `Save ${pending.length} ${pending.length === 1 ? 'change' : 'changes'}`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function markLabel(status: AttendanceStatus | null): string {
  switch (status) {
    case 'PRESENT':
      return '✓';
    case 'LATE':
      return 'late';
    case 'ABSENT':
      return '✕';
    case 'EXCUSED':
      return 'exc.';
    default:
      return '—';
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  loader: { marginTop: spacing.xl },
  header: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  when: { color: colors.textMuted, fontSize: 13 },
  count: { color: colors.success, fontSize: 14, fontWeight: '700', marginTop: spacing.xs },
  allButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  allButtonText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  list: { padding: spacing.md, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  rowIn: { borderColor: colors.success, backgroundColor: colors.surfaceAlt },
  rowOut: { opacity: 0.55 },
  rowText: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  form: { color: colors.textMuted, fontSize: 11 },
  mark: { color: colors.textMuted, fontSize: 15, fontWeight: '800', width: 36, textAlign: 'center' },
  markIn: { color: colors.success },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  save: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveDisabled: { opacity: 0.4 },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
