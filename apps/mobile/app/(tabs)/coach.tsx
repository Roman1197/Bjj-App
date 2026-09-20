import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAcademyDetail, useCoachAssignments, useRoster } from '../../src/api/queries';
import { useCoachAcademies } from '../../src/auth/session';
import { EmptyState } from '../../src/components/EmptyState';
import { RosterRow } from '../../src/components/RosterRow';
import { Segmented } from '../../src/components/Segmented';
import { colors, radius, spacing, TAP_TARGET } from '../../src/theme/tokens';

/**
 * Coach home. Answers the three questions a coach actually has when they open the app:
 * who has stopped showing up, what have I set, and how do I get my students in here.
 */
export default function CoachScreen() {
  const router = useRouter();
  const academies = useCoachAcademies();
  const [academyId, setAcademyId] = useState<string | null>(academies[0]?.id ?? null);

  // A coach can be added to a second gym while the app is open.
  useEffect(() => {
    if (academyId === null || !academies.some((a) => a.id === academyId)) {
      setAcademyId(academies[0]?.id ?? null);
    }
  }, [academies, academyId]);

  if (academyId === null) {
    return (
      <EmptyState
        title="No academy yet"
        body="Create an academy to invite your students, assign drills, and track who is actually training."
        action={{ label: 'Create an academy', onPress: () => router.push('/coach/create-academy') }}
      />
    );
  }

  return <CoachDashboard academyId={academyId} onSwitch={setAcademyId} academies={academies} />;
}

function CoachDashboard({
  academyId,
  academies,
  onSwitch,
}: {
  academyId: string;
  academies: Array<{ id: string; name: string }>;
  onSwitch: (id: string) => void;
}) {
  const router = useRouter();
  const academy = useAcademyDetail(academyId);
  // "Who has gone quiet" is the default question, so the dashboard asks it directly.
  const quiet = useRoster(academyId, { sort: 'activity', inactiveOnly: true });
  const openAssignments = useCoachAssignments(academyId, 'open');

  const refreshing = academy.isFetching || quiet.isFetching || openAssignments.isFetching;

  function refresh() {
    void academy.refetch();
    void quiet.refetch();
    void openAssignments.refetch();
  }

  async function shareInvite() {
    if (!academy.data) return;
    try {
      await Share.share({
        message: `Join ${academy.data.name} on BJJ Drills — invite code ${academy.data.inviteCode}`,
      });
    } catch {
      Alert.alert('Invite code', academy.data.inviteCode);
    }
  }

  if (academy.isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  if (academy.isError || !academy.data) {
    return (
      <EmptyState
        title="Could not load your academy"
        body="Check your connection and try again."
        action={{ label: 'Retry', onPress: refresh }}
      />
    );
  }

  const detail = academy.data;
  const quietCount = quiet.data?.length ?? 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />
      }
    >
      {academies.length > 1 && (
        <Segmented
          options={academies.map((a) => ({ value: a.id, label: a.name }))}
          value={academyId}
          onChange={onSwitch}
        />
      )}

      <Text style={styles.academyName}>{detail.name}</Text>
      <Text style={styles.academyMeta}>
        {detail.memberCount} {detail.memberCount === 1 ? 'member' : 'members'} ·{' '}
        {detail.coachCount} {detail.coachCount === 1 ? 'coach' : 'coaches'}
        {detail.seatLimit > 0 ? ` · ${detail.seatsUsed}/${detail.seatLimit} seats` : ''}
      </Text>

      <View style={styles.statRow}>
        <StatTile
          label="Gone quiet"
          value={quietCount}
          tone={quietCount > 0 ? 'warn' : 'normal'}
          onPress={() => router.push(`/coach/roster/${academyId}?inactiveOnly=true`)}
        />
        <StatTile
          label="Open assignments"
          value={openAssignments.data?.length ?? 0}
          onPress={() => router.push(`/coach/assignments/${academyId}`)}
        />
      </View>

      {/* Taking the register is the most frequent coach action, so it leads on its own row —
          three across left "Take attendance" touching its edges at 390px and clipping below. */}
      <Pressable
        style={[styles.action, styles.actionPrimary]}
        onPress={() => router.push(`/coach/attendance/${academyId}`)}
      >
        <Text style={styles.actionPrimaryText}>Take attendance</Text>
      </Pressable>
      <View style={styles.actionRow}>
        <Pressable
          style={styles.action}
          onPress={() => router.push(`/coach/assign?academyId=${academyId}`)}
        >
          <Text style={styles.actionText}>Assign</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => router.push(`/coach/roster/${academyId}`)}>
          <Text style={styles.actionText}>Roster</Text>
        </Pressable>
      </View>

      <Pressable style={styles.inviteCard} onPress={() => void shareInvite()}>
        <View style={styles.inviteTextWrap}>
          <Text style={styles.inviteLabel}>Invite code</Text>
          <Text style={styles.inviteCode}>{detail.inviteCode}</Text>
        </View>
        <Text style={styles.inviteAction}>Share</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>
        {quietCount > 0 ? 'Not training lately' : 'Everyone is training'}
      </Text>

      {quiet.isLoading ? (
        <ActivityIndicator color={colors.accent} style={styles.loaderInline} />
      ) : quietCount === 0 ? (
        <Text style={styles.allGood}>
          No athlete has gone more than two weeks without logging a session.
        </Text>
      ) : (
        (quiet.data ?? []).slice(0, 8).map((entry) => (
          <RosterRow
            key={entry.userId}
            entry={entry}
            onPress={() => router.push(`/coach/athlete/${academyId}/${entry.userId}`)}
          />
        ))
      )}

      {quietCount > 8 && (
        <Pressable onPress={() => router.push(`/coach/roster/${academyId}?inactiveOnly=true`)}>
          <Text style={styles.moreLink}>See all {quietCount}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function StatTile({
  label,
  value,
  tone = 'normal',
  onPress,
}: {
  label: string;
  value: number;
  tone?: 'normal' | 'warn';
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.tile} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.tileValue, tone === 'warn' && styles.tileValueWarn]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  loader: { marginTop: spacing.xl },
  loaderInline: { marginVertical: spacing.lg },
  academyName: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: spacing.sm },
  academyMeta: { color: colors.textMuted, fontSize: 13 },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  tileValue: { color: colors.text, fontSize: 26, fontWeight: '800' },
  tileValueWarn: { color: colors.accent },
  tileLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  action: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: TAP_TARGET,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimary: { backgroundColor: colors.accent, borderColor: colors.accent },
  actionText: { color: colors.text, fontWeight: '600' },
  actionPrimaryText: { color: '#fff', fontWeight: '700' },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  inviteTextWrap: { gap: 2 },
  inviteLabel: { color: colors.textMuted, fontSize: 11, textTransform: 'uppercase' },
  inviteCode: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  inviteAction: { color: colors.accent, fontWeight: '700' },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  allGood: { color: colors.textMuted, lineHeight: 20 },
  moreLink: { color: colors.accent, textAlign: 'center', paddingVertical: spacing.md },
});
