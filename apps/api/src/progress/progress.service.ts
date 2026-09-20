import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateTrainingSessionInput,
  LessonProgressInput,
  Ruleset,
  TrainingStats,
} from '@bjj/shared';
import { buildPage, cursorArgs, takeWithProbe } from '../common/pagination';
import { PrismaService } from '../common/prisma/prisma.service';
import { resolveProgress } from './lesson-progress';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async logSession(userId: string, input: CreateTrainingSessionInput) {
    return this.prisma.trainingSession.create({
      data: {
        userId,
        date: new Date(input.date),
        minutes: input.minutes,
        ruleset: input.ruleset,
        rounds: input.rounds,
        intensity: input.intensity,
        academyId: input.academyId,
        notes: input.notes,
        entries: {
          create: input.entries.map((e) => ({
            techniqueId: e.techniqueId,
            label: e.label,
            reps: e.reps,
            note: e.note,
          })),
        },
      },
      select: { id: true, date: true, minutes: true },
    });
  }

  async listSessions(userId: string, query: { cursor?: string; limit: number; from?: string; to?: string }) {
    const rows = await this.prisma.trainingSession.findMany({
      where: {
        userId,
        ...(query.from || query.to
          ? {
              date: {
                ...(query.from ? { gte: new Date(query.from) } : {}),
                ...(query.to ? { lte: new Date(query.to) } : {}),
              },
            }
          : {}),
      },
      orderBy: { id: 'desc' },
      take: takeWithProbe(query.limit),
      ...cursorArgs(query.cursor),
      select: {
        id: true,
        date: true,
        minutes: true,
        ruleset: true,
        rounds: true,
        intensity: true,
        notes: true,
        entries: {
          select: {
            reps: true,
            label: true,
            technique: { select: { slug: true, name: true } },
          },
        },
      },
    });
    return buildPage(rows, query.limit);
  }

  /**
   * The screen people open every day. Streaks are counted in *weeks* — nobody trains
   * seven days a week, and a daily streak that breaks on a rest day punishes good training.
   */
  async stats(userId: string): Promise<TrainingStats> {
    const sessions = await this.prisma.trainingSession.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      select: { date: true, minutes: true, ruleset: true },
    });

    const byRuleset: Record<Ruleset, number> = { GI: 0, NOGI: 0, BOTH: 0 };
    let totalMinutes = 0;
    const trainedWeeks = new Set<string>();

    for (const s of sessions) {
      totalMinutes += s.minutes;
      byRuleset[s.ruleset] += 1;
      trainedWeeks.add(isoWeekKey(s.date));
    }

    const mostDrilledRaw = await this.prisma.trainingSessionEntry.groupBy({
      by: ['techniqueId'],
      where: { session: { userId }, techniqueId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { techniqueId: 'desc' } },
      take: 5,
    });

    const techniques = await this.prisma.technique.findMany({
      where: { id: { in: mostDrilledRaw.flatMap((m) => (m.techniqueId ? [m.techniqueId] : [])) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(techniques.map((t) => [t.id, t.name]));

    const thisWeek = isoWeekKey(new Date());

    return {
      totalSessions: sessions.length,
      totalMinutes,
      currentStreakWeeks: countStreakWeeks(trainedWeeks),
      sessionsThisWeek: sessions.filter((s) => isoWeekKey(s.date) === thisWeek).length,
      byRuleset,
      mostDrilled: mostDrilledRaw.flatMap((m) =>
        m.techniqueId
          ? [{ techniqueId: m.techniqueId, name: nameById.get(m.techniqueId) ?? '', count: m._count._all }]
          : [],
      ),
    };
  }

  async updateLessonProgress(userId: string, lessonId: string, input: LessonProgressInput) {
    const [lesson, stored] = await Promise.all([
      this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          video: { select: { durationSeconds: true } },
          module: { select: { programId: true } },
        },
      }),
      this.prisma.lessonProgress.findUnique({
        where: { userId_lessonId: { userId, lessonId } },
        select: { secondsWatched: true, completedAt: true },
      }),
    ]);
    if (!lesson) throw new NotFoundException('Lesson not found');

    // The furthest point reached wins: `set` alone let a rewind, or a stale report from the
    // app's reporting interval, erase progress the athlete had already earned.
    const { secondsWatched, completed } = resolveProgress(
      input,
      stored,
      lesson.video?.durationSeconds ?? null,
    );

    await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: {
        userId,
        lessonId,
        secondsWatched,
        completedAt: completed ? new Date() : null,
      },
      update: {
        secondsWatched,
        // completedAt is sticky — resolveProgress already carried a stored completion forward.
        ...(completed && stored?.completedAt == null ? { completedAt: new Date() } : {}),
      },
    });

    await this.prisma.enrollment.updateMany({
      where: { userId, programId: lesson.module.programId },
      data: { lastLessonId: lessonId },
    });

    return { completed };
  }
}

/** ISO-8601 week key ("2026-W12") — the unit streaks are measured in. */
function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNumber = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Consecutive weeks with at least one session, counting back from this week or last week. */
function countStreakWeeks(trainedWeeks: Set<string>): number {
  let streak = 0;
  const cursor = new Date();
  // Allow the current week to be empty so a Monday-morning check-in doesn't show zero.
  if (!trainedWeeks.has(isoWeekKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 7);
  while (trainedWeeks.has(isoWeekKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 7);
  }
  return streak;
}
