import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type {
  AcademyDetail,
  AcademyRole,
  AdminAcademy,
  AssignableAthlete,
  AthleteDetail,
  Belt,
  RosterEntry,
  RosterQuery,
} from '@bjj/shared';
import { AttendanceService } from '../attendance/attendance.service';
import { isValidTimeZone } from '../attendance/timetable-math';
import type { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { assignmentTitle, isOverdue, OPEN_STATUSES } from '../assignments/assignment-view';
import { countOpenPerAthlete } from '../assignments/open-assignments';
import { sortRoster } from './roster';

export const createAcademySchema = z.object({
  name: z.string().min(2).max(100).trim(),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case only'),
  description: z.string().max(1000).optional(),
  city: z.string().max(80).optional(),
  countryCode: z.string().length(2).toUpperCase().optional(),
  /** The creating device's zone, so the timetable is right from the first slot. */
  timezone: z.string().max(64).refine(isValidTimeZone, 'Unknown time zone').optional(),
});

export const joinAcademySchema = z.object({ inviteCode: z.string().min(6).max(20).toUpperCase() });

export const changeRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(['COACH', 'ATHLETE']),
});

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AcademiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly attendance: AttendanceService,
  ) {}

  async create(ownerId: string, input: z.infer<typeof createAcademySchema>) {
    const taken = await this.prisma.academy.findUnique({
      where: { slug: input.slug },
      select: { id: true },
    });
    if (taken) throw new BadRequestException('That academy URL is already taken');

    return this.prisma.academy.create({
      data: {
        ...input,
        inviteCode: randomBytes(4).toString('hex').toUpperCase(),
        memberships: { create: { userId: ownerId, role: 'OWNER' } },
      },
      select: { id: true, name: true, slug: true, inviteCode: true },
    });
  }

  async joinByInviteCode(userId: string, inviteCode: string) {
    const academy = await this.prisma.academy.findUnique({
      where: { inviteCode },
      select: { id: true, name: true, slug: true, seatLimit: true },
    });
    if (!academy) throw new NotFoundException('Invalid invite code');

    // Seats are the B2B revenue model: a gym on a paid plan grants PRO to its members, and
    // only up to the number of seats it pays for.
    const activeSeats = await this.prisma.academyMembership.count({
      where: { academyId: academy.id, seatActive: true, leftAt: null },
    });
    const seatAvailable = academy.seatLimit > activeSeats;

    const membership = await this.prisma.academyMembership.upsert({
      where: { academyId_userId: { academyId: academy.id, userId } },
      create: { academyId: academy.id, userId, role: 'ATHLETE', seatActive: seatAvailable },
      update: { leftAt: null, seatActive: seatAvailable },
      select: { role: true, seatActive: true },
    });

    if (membership.seatActive) {
      await this.grantSeatEntitlement(userId, academy.id);
    }

    return { academy: { id: academy.id, name: academy.name, slug: academy.slug }, ...membership };
  }

  /** Academy header for the coach dashboard. Includes the invite code, so it is coach-only. */
  async listAll(): Promise<AdminAcademy[]> {
    const academies = await this.prisma.academy.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        createdAt: true,
        _count: { select: { memberships: { where: { leftAt: null } } } },
      },
    });
    return academies.map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug,
      city: a.city,
      memberCount: a._count.memberships,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  async detail(academyId: string, viewer: AuthenticatedUser): Promise<AcademyDetail> {
    const academy = await this.prisma.academy.findUnique({
      where: { id: academyId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        city: true,
        inviteCode: true,
        seatLimit: true,
        memberships: {
          where: { leftAt: null },
          select: { role: true, seatActive: true, userId: true },
        },
      },
    });
    if (!academy) throw new NotFoundException('Academy not found');

    // An admin who is not a member sees the academy as its owner would.
    const myRole =
      academy.memberships.find((m) => m.userId === viewer.id)?.role ??
      (viewer.role === 'ADMIN' ? 'OWNER' : undefined);
    // The guard already proved membership; this is belt-and-braces for a direct service call.
    if (!myRole) throw new NotFoundException('Academy not found');

    return {
      id: academy.id,
      name: academy.name,
      slug: academy.slug,
      description: academy.description,
      logoUrl: academy.logoUrl,
      city: academy.city,
      inviteCode: academy.inviteCode,
      myRole: myRole as AcademyRole,
      memberCount: academy.memberships.length,
      coachCount: academy.memberships.filter((m) => m.role !== 'ATHLETE').length,
      seatLimit: academy.seatLimit,
      seatsUsed: academy.memberships.filter((m) => m.seatActive).length,
    };
  }

  /** Coach dashboard: roster with progress, so a coach can see who is actually drilling. */
  async roster(academyId: string, query: RosterQuery): Promise<RosterEntry[]> {
    const members = await this.prisma.academyMembership.findMany({
      where: { academyId, leftAt: null },
      select: {
        role: true,
        seatActive: true,
        joinedAt: true,
        user: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true, belt: true, stripes: true } },
            _count: { select: { sessions: true, enrollments: true } },
          },
        },
      },
    });

    const userIds = members.map((m) => m.user.id);
    if (userIds.length === 0) return [];

    const since = new Date(Date.now() - THIRTY_DAYS_MS);
    const [recent, lastSessions, openAssignments] = await Promise.all([
      this.prisma.trainingSession.groupBy({
        by: ['userId'],
        where: { userId: { in: userIds }, date: { gte: since } },
        _count: { _all: true },
        _sum: { minutes: true },
      }),
      this.prisma.trainingSession.groupBy({
        by: ['userId'],
        where: { userId: { in: userIds } },
        _max: { date: true },
      }),
      this.prisma.assignment.findMany({
        where: {
          status: { in: OPEN_STATUSES },
          // Gym-wide assignments have no athleteId and are owed by every member.
          OR: [{ athleteId: { in: userIds } }, { academyId }],
        },
        select: {
          athleteId: true,
          completions: { where: { userId: { in: userIds } }, select: { userId: true, status: true } },
        },
      }),
    ]);

    const recentByUser = new Map(recent.map((r) => [r.userId, r]));
    const lastByUser = new Map(lastSessions.map((r) => [r.userId, r._max.date]));
    const openByUser = countOpenPerAthlete(openAssignments, userIds);

    const entries: RosterEntry[] = members.map((m) => ({
      userId: m.user.id,
      displayName: m.user.profile?.displayName ?? 'Athlete',
      avatarUrl: m.user.profile?.avatarUrl ?? null,
      belt: (m.user.profile?.belt ?? 'WHITE') as Belt,
      stripes: m.user.profile?.stripes ?? 0,
      role: m.role as AcademyRole,
      seatActive: m.seatActive,
      joinedAt: m.joinedAt.toISOString(),
      totalSessions: m.user._count.sessions,
      enrollments: m.user._count.enrollments,
      sessionsLast30Days: recentByUser.get(m.user.id)?._count._all ?? 0,
      minutesLast30Days: recentByUser.get(m.user.id)?._sum.minutes ?? 0,
      openAssignments: openByUser.get(m.user.id) ?? 0,
      lastTrainedAt: lastByUser.get(m.user.id)?.toISOString() ?? null,
    }));

    return sortRoster(entries, query);
  }

  /** Cheap list for the "who am I assigning this to" picker. Athletes only — coaches set
   *  homework, they are not the ones being given it. */
  async assignableAthletes(academyId: string): Promise<AssignableAthlete[]> {
    const members = await this.prisma.academyMembership.findMany({
      where: { academyId, leftAt: null, role: 'ATHLETE' },
      orderBy: { joinedAt: 'asc' },
      select: {
        user: {
          select: { id: true, profile: { select: { displayName: true, avatarUrl: true, belt: true } } },
        },
      },
    });

    return members
      .map((m) => ({
        userId: m.user.id,
        displayName: m.user.profile?.displayName ?? 'Athlete',
        avatarUrl: m.user.profile?.avatarUrl ?? null,
        belt: (m.user.profile?.belt ?? 'WHITE') as Belt,
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  /**
   * Everything a coach needs on one athlete. Scoped to the academy: a coach sees this
   * athlete's *own* training totals, but only the assignments set by this academy.
   */
  async athleteDetail(academyId: string, athleteId: string): Promise<AthleteDetail> {
    const membership = await this.prisma.academyMembership.findUnique({
      where: { academyId_userId: { academyId, userId: athleteId } },
      select: {
        role: true,
        joinedAt: true,
        leftAt: true,
        user: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true,
                avatarUrl: true,
                belt: true,
                stripes: true,
                trainingSince: true,
              },
            },
            _count: { select: { lessonProgress: true } },
          },
        },
      },
    });

    if (!membership || membership.leftAt) {
      throw new NotFoundException('Athlete is not a member of this academy');
    }

    const since = new Date(Date.now() - THIRTY_DAYS_MS);
    const [
      totals,
      recentTotals,
      recentSessions,
      assignments,
      enrollments,
      completedLessons,
      attendance,
    ] = await Promise.all([
        this.prisma.trainingSession.aggregate({
          where: { userId: athleteId },
          _count: { _all: true },
          _sum: { minutes: true },
          _max: { date: true },
        }),
        this.prisma.trainingSession.aggregate({
          where: { userId: athleteId, date: { gte: since } },
          _count: { _all: true },
          _sum: { minutes: true },
        }),
        this.prisma.trainingSession.findMany({
          where: { userId: athleteId },
          orderBy: { date: 'desc' },
          take: 10,
          select: { id: true, date: true, minutes: true, ruleset: true, rounds: true, intensity: true },
        }),
        this.prisma.assignment.findMany({
          // A personal assignment carries no academyId (exactly one of athleteId/academyId is
          // set), so it is tied to this academy through its COACH's membership. Without that
          // join, a coach would see homework set for this athlete by a different gym.
          where: {
            OR: [
              { academyId },
              {
                athleteId,
                coach: {
                  memberships: {
                    some: { academyId, role: { in: ['OWNER', 'COACH'] }, leftAt: null },
                  },
                },
              },
            ],
          },
          orderBy: { id: 'desc' },
          take: 20,
          select: {
            id: true,
            status: true,
            dueAt: true,
            athleteId: true,
            technique: { select: { name: true } },
            program: { select: { title: true } },
            // This athlete's own progress row. Reading `status` off the assignment would show
            // a gym-wide task as untouched even after this athlete finished it.
            completions: { where: { userId: athleteId }, select: { status: true }, take: 1 },
          },
        }),
        this.prisma.enrollment.findMany({
          where: { userId: athleteId },
          select: {
            programId: true,
            program: {
              select: { title: true, modules: { select: { _count: { select: { lessons: true } } } } },
            },
          },
        }),
        this.prisma.lessonProgress.findMany({
          where: { userId: athleteId, completedAt: { not: null } },
          select: { lesson: { select: { module: { select: { programId: true } } } } },
        }),
        this.attendance.summaryFor(academyId, athleteId),
      ]);

    const completedByProgram = new Map<string, number>();
    for (const row of completedLessons) {
      const programId = row.lesson.module.programId;
      completedByProgram.set(programId, (completedByProgram.get(programId) ?? 0) + 1);
    }

    return {
      userId: membership.user.id,
      displayName: membership.user.profile?.displayName ?? 'Athlete',
      avatarUrl: membership.user.profile?.avatarUrl ?? null,
      belt: (membership.user.profile?.belt ?? 'WHITE') as Belt,
      stripes: membership.user.profile?.stripes ?? 0,
      role: membership.role as AcademyRole,
      joinedAt: membership.joinedAt.toISOString(),
      trainingSince: membership.user.profile?.trainingSince?.toISOString() ?? null,
      stats: {
        totalSessions: totals._count._all,
        totalMinutes: totals._sum.minutes ?? 0,
        sessionsLast30Days: recentTotals._count._all,
        minutesLast30Days: recentTotals._sum.minutes ?? 0,
        lastTrainedAt: totals._max.date?.toISOString() ?? null,
        lessonsCompleted: completedLessons.length,
      },
      attendance,
      recentSessions: recentSessions.map((s) => ({
        id: s.id,
        date: s.date.toISOString(),
        minutes: s.minutes,
        ruleset: s.ruleset,
        rounds: s.rounds,
        intensity: s.intensity,
      })),
      assignments: assignments.map((a) => {
        const status = a.completions[0]?.status ?? 'ASSIGNED';
        return {
          id: a.id,
          title: assignmentTitle(a),
          status,
          dueAt: a.dueAt?.toISOString() ?? null,
          isOverdue: isOverdue(a.dueAt, status),
        };
      }),
      programs: enrollments.map((e) => ({
        programId: e.programId,
        title: e.program.title,
        lessonsCompleted: completedByProgram.get(e.programId) ?? 0,
        lessonTotal: e.program.modules.reduce((sum, m) => sum + m._count.lessons, 0),
      })),
    };
  }

  async changeRole(academyId: string, input: z.infer<typeof changeRoleSchema>, actorId: string) {
    const membership = await this.prisma.academyMembership.findUnique({
      where: { academyId_userId: { academyId, userId: input.userId } },
      select: { role: true },
    });
    if (!membership) throw new NotFoundException('Not a member of this academy');
    if (membership.role === 'OWNER') throw new BadRequestException('Cannot change the owner role');

    await this.prisma.$transaction([
      this.prisma.academyMembership.update({
        where: { academyId_userId: { academyId, userId: input.userId } },
        data: { role: input.role },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'membership.role_change',
          subject: `user:${input.userId}`,
          metadata: { academyId, role: input.role },
        },
      }),
    ]);
  }

  private async grantSeatEntitlement(userId: string, academyId: string): Promise<void> {
    const subscription = await this.prisma.subscription.findFirst({
      where: { academyId, status: { in: ['ACTIVE', 'TRIALING', 'GRACE_PERIOD'] } },
      select: { id: true, currentPeriodEnd: true, product: { select: { grantsTier: true } } },
      orderBy: { currentPeriodEnd: 'desc' },
    });
    if (!subscription) return;

    await this.prisma.entitlement.create({
      data: {
        userId,
        tier: subscription.product.grantsTier,
        source: 'ACADEMY_SEAT',
        sourceRef: subscription.id,
        expiresAt: subscription.currentPeriodEnd,
      },
    });
    await this.entitlements.invalidate(userId);
  }
}
