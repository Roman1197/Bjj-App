import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ProgramLesson } from '@bjj/shared';
import {
  isPlaybackTicket,
  useLessonProgress,
  usePlayback,
  useProgram,
} from '../../../../src/api/queries';
import { EmptyState } from '../../../../src/components/EmptyState';
import { colors, radius, spacing } from '../../../../src/theme/tokens';

/** How often watch position is reported. Often enough to survive a crash, rarely enough to
 *  not hammer the API from a phone on gym wifi. */
const REPORT_INTERVAL_MS = 15_000;

export default function LessonScreen() {
  const router = useRouter();
  const { slug, lessonId } = useLocalSearchParams<{ slug: string; lessonId: string }>();
  const { data: program, isLoading } = useProgram(slug);
  const reportProgress = useLessonProgress(slug);

  // The program payload already carries every lesson, so the lesson screen needs no endpoint
  // of its own — it reads the cached program and picks one out.
  const lessons = useMemo(
    () => program?.modules.flatMap((m) => m.lessons) ?? [],
    [program],
  );
  const index = lessons.findIndex((l) => l.id === lessonId);
  const lesson: ProgramLesson | undefined = index >= 0 ? lessons[index] : undefined;

  const { data: ticket } = usePlayback(lesson?.videoId ?? null);
  const playbackUrl = ticket && isPlaybackTicket(ticket) ? ticket.hlsUrl : null;
  const player = useVideoPlayer(playbackUrl, (p) => {
    p.loop = false;
  });

  /**
   * Everything the reporter touches lives in a ref, so its effects can carry NO dependencies.
   * `reportProgress` and `player` get fresh identities on every render, so depending on them
   * tore down the interval and re-fired the unmount report on each one.
   */
  const watchedRef = useRef(0);
  const lessonIdRef = useRef(lessonId);
  const playerRef = useRef(player);
  const mutateRef = useRef(reportProgress.mutate);
  lessonIdRef.current = lessonId;
  playerRef.current = player;
  mutateRef.current = reportProgress.mutate;

  /** Reads the live position first, so "mark as done" before the first tick isn't 0 seconds. */
  const report = useCallback((completed: boolean) => {
    const live = playerRef.current?.currentTime ?? 0;
    watchedRef.current = Math.max(watchedRef.current, Number.isFinite(live) ? live : 0);
    const seconds = Math.floor(watchedRef.current);
    if (seconds <= 0 && !completed) return;
    mutateRef.current({ lessonId: lessonIdRef.current, secondsWatched: seconds, completed });
  }, []);

  useEffect(() => {
    if (playbackUrl === null) return undefined;

    const timer = setInterval(() => {
      if (playerRef.current?.playing) report(false);
    }, REPORT_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [playbackUrl, report]);

  // Leaving the screen must not lose the last few seconds of watching. Mount-only.
  useEffect(
    () => () => {
      report(false);
    },
    [report],
  );

  // A new lesson starts its own watch position; otherwise Next carried the old one over.
  useEffect(() => {
    watchedRef.current = 0;
  }, [lessonId]);

  if (isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  if (!program || !lesson) {
    return (
      <EmptyState
        title="Lesson not found"
        body="It may have been moved or removed from this program."
        action={{ label: 'Back to program', onPress: () => router.replace(`/programs/${slug}`) }}
      />
    );
  }

  // Entitlements can lapse between opening the program and opening a lesson.
  if (!lesson.isUnlocked) {
    return (
      <EmptyState
        title="This lesson is locked"
        body={`Included with ${program.accessTier}.`}
        action={{ label: 'See plans', onPress: () => router.push('/paywall') }}
      />
    );
  }

  const previous = index > 0 ? lessons[index - 1] : undefined;
  const next = index < lessons.length - 1 ? lessons[index + 1] : undefined;

  function goTo(target: ProgramLesson | undefined) {
    if (!target) return;
    report(false);
    if (!target.isUnlocked) {
      router.push('/paywall');
      return;
    }
    // replace, not push: walking a 40-lesson program shouldn't build a 40-deep back stack.
    router.replace(`/programs/${slug}/lesson/${target.id}`);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {playbackUrl !== null ? (
        <VideoView style={styles.video} player={player} allowsFullscreen nativeControls />
      ) : (
        <View style={[styles.video, styles.videoPending]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.stepper}>
          Lesson {index + 1} of {lessons.length}
        </Text>
        <Text style={styles.title}>{lesson.title}</Text>

        {(lesson.drillReps !== null || lesson.drillMinutes !== null) && (
          <Text style={styles.drill}>
            Drill:{' '}
            {lesson.drillReps !== null
              ? `${lesson.drillReps} reps`
              : `${lesson.drillMinutes} minutes`}
          </Text>
        )}

        {lesson.technique && (
          <Pressable onPress={() => router.push(`/technique/${lesson.technique?.slug}`)}>
            <Text style={styles.techniqueLink}>
              Full breakdown: {lesson.technique.name} →
            </Text>
          </Pressable>
        )}

        {lesson.notes && <Text style={styles.notes}>{lesson.notes}</Text>}

        <Pressable
          style={[
            styles.completeButton,
            lesson.isCompleted && styles.completeButtonDone,
            reportProgress.isPending && styles.completeButtonBusy,
          ]}
          disabled={reportProgress.isPending || lesson.isCompleted}
          onPress={() => report(true)}
        >
          <Text style={[styles.completeText, lesson.isCompleted && styles.completeTextDone]}>
            {lesson.isCompleted ? '✓ Completed' : reportProgress.isPending ? 'Saving…' : 'Mark as done'}
          </Text>
        </Pressable>

        <View style={styles.navRow}>
          <Pressable
            style={[styles.navButton, !previous && styles.navButtonDisabled]}
            disabled={!previous}
            onPress={() => goTo(previous)}
          >
            <Text style={styles.navText}>← Previous</Text>
          </Pressable>
          <Pressable
            style={[styles.navButton, !next && styles.navButtonDisabled]}
            disabled={!next}
            onPress={() => goTo(next)}
          >
            <Text style={styles.navText}>Next →</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  videoPending: { alignItems: 'center', justifyContent: 'center' },
  body: { padding: spacing.md },
  stepper: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: spacing.xs },
  drill: { color: colors.gold, fontSize: 14, fontWeight: '600', marginTop: spacing.sm },
  techniqueLink: { color: colors.accent, fontSize: 14, marginTop: spacing.md },
  notes: { color: colors.text, lineHeight: 22, marginTop: spacing.md },
  completeButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  completeButtonDone: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.success },
  completeButtonBusy: { opacity: 0.6 },
  completeText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  completeTextDone: { color: colors.success },
  navRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  navButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  navButtonDisabled: { opacity: 0.35 },
  navText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});
