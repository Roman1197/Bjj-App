import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AttendanceRow,
  AttendanceStatus,
  AttendanceSummary,
  Belt,
  ClassAttendance,
  ClassQuery,
  ClassSessionSummary,
  CreateClassInput,
  MarkAttendanceInput,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  defaultClassTitle,
  RECENT_CLASS_WINDOW,
  summarizeAttendance,
  tallyClass,
} from './attendance-math';
import { localHourIn } from './timetable-math';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async createClass(academyId: string, coachId: string, input: CreateClassInput) {
    const startsAt = input.startsAt ? new Date(input.startsAt) : new Date();
    const academy = await this.prisma.academy.findUnique({
      where: { id: academyId },
      select: { timezone: true },
    });
    const hour = localHourIn(academy?.timezone ?? 'UTC', startsAt);

    const session = await this.prisma.classSession.create({
      data: {
        academyId,
        coachId,
        title: input.title ?? defaultClassTitle(hour, input.ruleset),
        startsAt,
        durationMinutes: input.durationMinutes,
        ruleset: input.ruleset,
        notes: input.notes,
      },
      select: { id: true, title: true, startsAt: true },
    });

    return {
      id: session.id,
      title: session.title,
      startsAt: session.startsAt.toISOString(),
    };
  }

  async listClasses(academyId: string, query: ClassQuery): Promise<ClassSessionSummary[]> {
    const sessions = await this.prisma.classSession.findMany({
      where: {
        academyId,
        ...(query.from || query.to
          ? {
              startsAt: {
                ...(query.from ? { gte: new Date(query.from) } : {}),
                ...(query.to ? { lte: new Date(query.to) } : {}),
              },
            }
          : {}),
      },
      orderBy: { startsAt: 'desc' },
      take: query.limit,
      select: {
        id: true,
        title: true,
        startsAt: true,
        durationMinutes: true,
        ruleset: true,
        notes: true,
        coach: { select: { id: true, profile: { select: { displayName: true } } } },
        attendance: { select: { status: true } },
      },
    });

    const rosterSize = await this.athleteCount(academyId);

    return sessions.map((session) => ({
      id: session.id,
      title: session.title,
      startsAt: session.startsAt.toISOString(),
      durationMinutes: session.durationMinutes,
      ruleset: session.ruleset,
      notes: session.notes,
      coach: session.coach
        ? { id: session.coach.id, displayName: session.coach.profile?.displayName ?? 'Coach' }
        : null,
      rosterSize,
      ...tallyClass(
        session.attendance.map((a) => a.status),
        rosterSize,
      ),
    }));
  }

  /**
   * The attendance-taking screen's payload: the class, plus every current roster member with
   * their status for it and their recent form. One request, because a coach on gym wifi with
   * 30 athletes in front of them cannot wait for 30.
   */
  async classAttendance(academyId: string, classId: string): Promise<ClassAttendance> {
    const session = await this.prisma.classSession.findFirst({
      where: { id: classId, academyId },
      select: {
        id: true,
        title: true,
        startsAt: true,
        durationMinutes: true,
        ruleset: true,
        notes: true,
        coach: { select: { id: true, profile: { select: { displayName: true } } } },
        attendance: { select: { userId: true, status: true } },
      },
    });
    if (!session) throw new NotFoundException('Class not found');

    const members = await this.prisma.academyMembership.findMany({
      where: { academyId, leftAt: null, role: 'ATHLETE' },
      select: {
        user: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true, belt: true, stripes: true } },
          },
        },
      },
    });

    const statusByUser = new Map(session.attendance.map((a) => [a.userId, a.status]));
    const recent = await this.recentForm(
      academyId,
      members.map((m) => m.user.id),
    );

    const rows: AttendanceRow[] = members
      .map((m) => ({
        userId: m.user.id,
        displayName: m.user.profile?.displayName ?? 'Athlete',
        avatarUrl: m.user.profile?.avatarUrl ?? null,
        belt: (m.user.profile?.belt ?? 'WHITE') as Belt,
        stripes: m.user.profile?.stripes ?? 0,
        status: statusByUser.get(m.user.id) ?? null,
        recentAttended: recent.attendedByUser.get(m.user.id) ?? 0,
        recentTotal: recent.total,
      }))
      // Alphabetical: a coach scans for a name, and a stable order stops rows jumping
      // under their thumb as they tap.
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    const rosterSize = members.length;

    return {
      session: {
        id: session.id,
        title: session.title,
        startsAt: session.startsAt.toISOString(),
        durationMinutes: session.durationMinutes,
        ruleset: session.ruleset,
        notes: session.notes,
        coach: session.coach
          ? { id: session.coach.id, displayName: session.coach.profile?.displayName ?? 'Coach' }
          : null,
        rosterSize,
        ...tallyClass(
          session.attendance.map((a) => a.status),
          rosterSize,
        ),
      },
      rows,
    };
  }

  /**
   * Bulk mark. The screen holds local state and saves once, so this takes the whole class in
   * one request and is idempotent — saving twice changes nothing.
   */
  async mark(
    academyId: string,
    classId: string,
    markedById: string,
    input: MarkAttendanceInput,
  ): Promise<{ marked: number; cleared: number }> {
    const session = await this.prisma.classSession.findFirst({
      where: { id: classId, academyId },
      select: { id: true },
    });
    if (!session) throw new NotFoundException('Class not found');

    // Only people who actually belong to this academy can be marked, so a forged userId
    // cannot attach an attendance record to a stranger.
    const memberIds = new Set(
      (
        await this.prisma.academyMembership.findMany({
          where: {
            academyId,
            leftAt: null,
            userId: { in: input.entries.map((e) => e.userId) },
          },
          select: { userId: true },
        })
      ).map((m) => m.userId),
    );

    const unknown = input.entries.filter((e) => !memberIds.has(e.userId));
    if (unknown.length > 0) {
      throw new ForbiddenException('One or more athletes are not members of this academy');
    }

    const toClear = input.entries.flatMap((e) => (e.status === null ? [e.userId] : []));
    const toSet = input.entries.flatMap((e) =>
      e.status === null ? [] : [{ userId: e.userId, status: e.status }],
    );

    await this.prisma.$transaction([
      ...(toClear.length > 0
        ? [
            this.prisma.attendance.deleteMany({
              where: { classSessionId: classId, userId: { in: toClear } },
            }),
          ]
        : []),
      ...toSet.map((entry) =>
        this.prisma.attendance.upsert({
          where: { classSessionId_userId: { classSessionId: classId, userId: entry.userId } },
          create: {
            classSessionId: classId,
            userId: entry.userId,
            status: entry.status,
            markedById,
          },
          update: { status: entry.status, markedById, markedAt: new Date() },
        }),
      ),
      this.prisma.auditLog.create({
        data: {
          actorId: markedById,
          action: 'attendance.mark',
          subject: `class:${classId}`,
          metadata: { academyId, set: toSet.length, cleared: toClear.length },
        },
      }),
    ]);

    return { marked: toSet.length, cleared: toClear.length };
  }

  async deleteClass(academyId: string, classId: string, actorId: string): Promise<void> {
    const session = await this.prisma.classSession.findFirst({
      where: { id: classId, academyId },
      select: { id: true },
    });
    if (!session) throw new NotFoundException('Class not found');

    // Attendance cascades with the class; the audit row is what survives.
    await this.prisma.$transaction([
      this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'attendance.class_delete',
          subject: `class:${classId}`,
          metadata: { academyId },
        },
      }),
      this.prisma.classSession.delete({ where: { id: classId } }),
    ]);
  }

  /** One athlete's attendance over the academy's classes in a window (default 90 days). */
  async summaryFor(
    academyId: string,
    athleteId: string,
    since: Date = new Date(Date.now() - 90 * 86_400_000),
  ): Promise<AttendanceSummary> {
    const [held, records] = await Promise.all([
      this.prisma.classSession.findMany({
        where: { academyId, startsAt: { gte: since, lte: new Date() } },
        select: { id: true, startsAt: true },
      }),
      this.prisma.attendance.findMany({
        where: { userId: athleteId, classSession: { academyId, startsAt: { gte: since } } },
        select: { status: true, classSessionId: true, classSession: { select: { startsAt: true } } },
      }),
    ]);

    return summarizeAttendance(
      held,
      new Map(
        records.map((r) => [
          r.classSessionId,
          { status: r.status as AttendanceStatus, startsAt: r.classSession.startsAt },
        ]),
      ),
    );
  }

  private async athleteCount(academyId: string): Promise<number> {
    return this.prisma.academyMembership.count({
      where: { academyId, leftAt: null, role: 'ATHLETE' },
    });
  }

  /** "3 of last 10" beside each name, so a coach sees who has been drifting while marking. */
  private async recentForm(
    academyId: string,
    userIds: string[],
  ): Promise<{ total: number; attendedByUser: Map<string, number> }> {
    if (userIds.length === 0) return { total: 0, attendedByUser: new Map() };

    const recentClasses = await this.prisma.classSession.findMany({
      where: { academyId, startsAt: { lte: new Date() } },
      orderBy: { startsAt: 'desc' },
      take: RECENT_CLASS_WINDOW,
      select: { id: true },
    });
    if (recentClasses.length === 0) return { total: 0, attendedByUser: new Map() };

    const grouped = await this.prisma.attendance.groupBy({
      by: ['userId'],
      where: {
        classSessionId: { in: recentClasses.map((c) => c.id) },
        userId: { in: userIds },
        status: { in: ['PRESENT', 'LATE'] },
      },
      _count: { _all: true },
    });

    return {
      total: recentClasses.length,
      attendedByUser: new Map(grouped.map((g) => [g.userId, g._count._all])),
    };
  }
}
