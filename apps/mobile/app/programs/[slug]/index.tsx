import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { nextLesson, programProgress, type ProgramLesson } from '@bjj/shared';
import { ApiError } from '../../../src/api/client';
import { useEnroll, useProgram } from '../../../src/api/queries';
import { Avatar } from '../../../src/components/Avatar';
import { EmptyState } from '../../../src/components/EmptyState';
import { LockBadge } from '../../../src/components/LockBadge';
import { ProgressBar } from '../../../src/components/ProgressBar';
import { colors, radius, spacing } from '../../../src/theme/tokens';

/**
 * The curriculum IS the sales pitch, so a locked program still shows every module and lesson
 * title — only the coaching notes and playback are withheld.
 */
export default function ProgramScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: program, isLoading, isError, isFetching, refetch } = useProgram(slug);
  const enroll = useEnroll(slug);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  if (isError || !program) {
    return (
      <EmptyState
        title="Program not available"
        body="It may be unpublished, or reserved for a higher tier."
        action={{ label: 'Retry', onPress: () => void refetch() }}
      />
    );
  }

  const progress = programProgress(program);
  const resume = nextLesson(program);
  const isEnrolled = program.enrollment !== null;

  function openLesson(lesson: ProgramLesson) {
    if (!lesson.isUnlocked) {
      router.push('/paywall');
      return;
    }
    router.push(`/programs/${slug}/lesson/${lesson.id}`);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={colors.accent} />
      }
    >
      {program.coverUrl ? (
        <Image source={{ uri: program.coverUrl }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverEmpty]} />
      )}

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{program.title}</Text>
          {!program.isUnlocked && (
            <LockBadge tier={program.accessTier} unlocksAt={program.unlocksAt} />
          )}
        </View>

        {program.subtitle && <Text style={styles.subtitle}>{program.subtitle}</Text>}

        <Text style={styles.meta}>
          {[
            program.level.toLowerCase(),
            program.ruleset === 'BOTH' ? 'gi & no-gi' : program.ruleset.toLowerCase(),
            `${progress.total} ${progress.total === 1 ? 'lesson' : 'lessons'}`,
            `${program.modules.length} ${program.modules.length === 1 ? 'module' : 'modules'}`,
          ].join(' · ')}
        </Text>

        {program.coach && (
          <View style={styles.coachRow}>
            <Avatar
              displayName={program.coach.displayName}
              avatarUrl={program.coach.avatarUrl}
              size={32}
            />
            <Text style={styles.coachName}>{program.coach.displayName}</Text>
          </View>
        )}

        {isEnrolled && progress.total > 0 && (
          <View style={styles.progressBlock}>
            <ProgressBar
              completed={progress.completed}
              total={progress.total}
              label={`${Math.round(progress.ratio * 100)}%`}
            />
          </View>
        )}

        {/* Primary action shifts with state: upgrade → enrol → continue. */}
        {!program.isUnlocked ? (
          <Pressable style={styles.ctaGold} onPress={() => router.push('/paywall')}>
            <Text style={styles.ctaGoldText}>
              {program.unlocksAt ? 'Get early access with Elite' : `Unlock with ${program.accessTier}`}
            </Text>
          </Pressable>
        ) : !isEnrolled ? (
          <Pressable
            style={[styles.cta, enroll.isPending && styles.ctaDisabled]}
            disabled={enroll.isPending}
            onPress={() =>
              enroll.mutate(program.id, {
                // Entitlements can lapse between loading the screen and tapping start.
                onError: (error) => {
                  if (error instanceof ApiError && error.isEarlyAccessOnly) {
                    Alert.alert('Not out yet', `This opens on ${formatDate(error.unlocksAt)}.`);
                    return;
                  }
                  Alert.alert('Could not start', 'Please try again in a moment.');
                  void refetch();
                },
              })
            }
          >
            <Text style={styles.ctaText}>{enroll.isPending ? 'Starting…' : 'Start this program'}</Text>
          </Pressable>
        ) : resume ? (
          <Pressable style={styles.cta} onPress={() => openLesson(resume)}>
            <Text style={styles.ctaText}>
              {progress.completed === 0
                ? 'Start first lesson'
                : progress.completed === progress.total
                  ? 'Rewatch from the start'
                  : 'Continue'}
            </Text>
          </Pressable>
        ) : null}

        {program.standaloneSku !== null && !program.isUnlocked && (
          <Text style={styles.standalone}>
            Also available as a one-off purchase — see plans for details.
          </Text>
        )}

        {program.description && <Text style={styles.description}>{program.description}</Text>}

        <Text style={styles.sectionTitle}>Curriculum</Text>

        {program.modules.length === 0 ? (
          <Text style={styles.muted}>Lessons are still being added to this program.</Text>
        ) : (
          program.modules.map((module, index) => {
            const moduleLessons = module.lessons;
            const moduleDone = moduleLessons.filter((l) => l.isCompleted).length;
            // First module open by default; a coach's program is browsed top-down.
            const isOpen = expanded[module.id] ?? index === 0;

            return (
              <View key={module.id} style={styles.module}>
                <Pressable
                  style={styles.moduleHeader}
                  onPress={() => setExpanded((prev) => ({ ...prev, [module.id]: !isOpen }))}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                >
                  <View style={styles.moduleHeaderText}>
                    <Text style={styles.moduleTitle}>
                      {index + 1}. {module.title}
                    </Text>
                    <Text style={styles.moduleMeta}>
                      {moduleDone}/{moduleLessons.length} done
                      {module.summary ? ` · ${module.summary}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.chevron}>{isOpen ? '−' : '+'}</Text>
                </Pressable>

                {isOpen &&
                  moduleLessons.map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lesson} onPress={() => openLesson(lesson)} />
                  ))}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function formatDate(iso: string | null): string {
  return iso === null
    ? 'a later date'
    : new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
}

function LessonRow({ lesson, onPress }: { lesson: ProgramLesson; onPress: () => void }) {
  const minutes = lesson.durationSeconds ? Math.round(lesson.durationSeconds / 60) : null;
  const drill = lesson.drillReps
    ? `${lesson.drillReps} reps`
    : lesson.drillMinutes
      ? `${lesson.drillMinutes} min drill`
      : null;

  return (
    <Pressable style={styles.lessonRow} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.lessonMark, lesson.isCompleted && styles.lessonMarkDone]}>
        {lesson.isCompleted ? '✓' : lesson.isUnlocked ? '▸' : '🔒'}
      </Text>

      <View style={styles.lessonText}>
        <Text style={[styles.lessonTitle, !lesson.isUnlocked && styles.lessonTitleLocked]} numberOfLines={2}>
          {lesson.title}
        </Text>
        {(minutes !== null || drill !== null || lesson.isPreview) && (
          <Text style={styles.lessonMeta}>
            {[lesson.isPreview ? 'Free sample' : null, minutes ? `${minutes} min` : null, drill]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surfaceAlt },
  coverEmpty: { borderBottomWidth: 1, borderBottomColor: colors.border },
  body: { padding: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', flexShrink: 1 },
  subtitle: { color: colors.text, fontSize: 15, marginTop: spacing.xs },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  coachName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  progressBlock: { marginTop: spacing.md },
  cta: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  ctaDisabled: { opacity: 0.6 },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  ctaGold: {
    backgroundColor: colors.gold,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  ctaGoldText: { color: '#10101A', fontWeight: '700', fontSize: 15 },
  standalone: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
  description: { color: colors.text, lineHeight: 22, marginTop: spacing.lg },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  muted: { color: colors.textMuted, fontSize: 14 },
  module: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  moduleHeaderText: { flex: 1 },
  moduleTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  moduleMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  chevron: { color: colors.textMuted, fontSize: 20, fontWeight: '700', width: 16, textAlign: 'center' },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  lessonMark: { color: colors.textMuted, fontSize: 13, width: 18, textAlign: 'center' },
  lessonMarkDone: { color: colors.success, fontWeight: '800' },
  lessonText: { flex: 1 },
  lessonTitle: { color: colors.text, fontSize: 14 },
  lessonTitleLocked: { color: colors.textMuted },
  lessonMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});
