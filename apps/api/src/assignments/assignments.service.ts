import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AssignmentStatus,
  AthleteAssignment,
  CoachAssignment,
  CoachAssignmentQuery,
  CreateAssignmentInput,
} from '@bjj/shared';
import type { AuthenticatedUser } from '../auth/types';
import { PrismaService } from '../common/prisma/prisma.service';
import { isOverdue, OPEN_STATUSES } from './assignment-view';

@Injectable()
export class AssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A coach may only assign work to athletes who share an academy where the coach actually
   * coaches. Without this check, any user could assign homework to any other user by id.
   */
  async create(coach: AuthenticatedUser, input: CreateAssignmentInput) {
    const coachId = coach.id;
    if (coach.role === 'ADMIN') return this.createAsAdmin(coachId, input);

    const coachAcademies = await this.prisma.academyMembership.findMany({
      where: { userId: coachId, role: { in: ['OWNER', 'COACH'] }, leftAt: null },
      select: { academyId: true },
    });
    const coachedIds = new Set(coachAcademies.map((m) => m.academyId));

    if (input.academyId && !coachedIds.has(input.academyId)) {
      throw new ForbiddenException('You do not coach at this academy');
    }

    if (input.athleteId) {
      const shared = await this.prisma.academyMembership.findFirst({
        where: { userId: input.athleteId, academyId: { in: [...coachedIds] }, leftAt: null },
        select: { id: true },
      });
      if (!shared) throw new ForbiddenException('That athlete is not in one of your academies');
    }

    return this.insert(coachId, input);
  }

  /**
   * Admins can assign at any academy, or to any athlete, without coaching there. The target
   * still has to exist, and the assignment is recorded in the audit log under the admin.
   */
  private async createAsAdmin(adminId: string, input: CreateAssignmentInput) {
    if (input.academyId) {
      const academy = await this.prisma.academy.findUnique({ where: { id: input.academyId }, select: { id: true } });
      if (!academy) throw new NotFoundException('Academy not found');
    }
    if (input.athleteId) {
      const athlete = await this.prisma.user.findUnique({ where: { id: input.athleteId }, select: { id: true } });
      if (!athlete) throw new NotFoundException('Athlete not found');
    }
    const created = await this.insert(adminId, input);
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: 'admin.assignment_create',
        subject: input.academyId ? `academy:${input.academyId}` : `user:${input.athleteId}`,
        metadata: { assignmentId: created.id },
      },
    });
    return created;
  }

  private insert(coachId: string, input: CreateAssignmentInput) {
    return this.prisma.assignment.create({
      data: {
        coachId,
        athleteId: input.athleteId,
        academyId: input.academyId,
        programId: input.programId,
        techniqueId: input.techniqueId,
        message: input.message,
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
      },
      select: { id: true, dueAt: true, status: true },
    });
  }

  /** The athlete's "this week" list: personal assignments plus anything set for their gyms. */
  async listForAthlete(userId: string): Promise<AthleteAssignment[]> {
    const memberships = await this.prisma.academyMembership.findMany({
      where: { userId, leftAt: null },
      select: { academyId: true },
    });

    const assignments = await this.prisma.assignment.findMany({
      where: {
        OR: [{ athleteId: userId }, { academyId: { in: memberships.map((m) => m.academyId) } }],
        // The coach's own lifecycle: a cancelled assignment disappears for everyone.
        status: { in: OPEN_STATUSES },
      },
      orderBy: [{ dueAt: 'asc' }, { id: 'desc' }],
      take: 50,
      select: {
        id: true,
        message: true,
        dueAt: true,
        academyId: true,
        coach: { select: { profile: { select: { displayName: true, avatarUrl: true } } } },
        program: { select: { slug: true, title: true } },
        technique: { select: { slug: true, name: true } },
        // This athlete's own progress row, if any.
        completions: {
          where: { userId },
          select: { status: true },
          take: 1,
        },
      },
    });

    return assignments.flatMap((a) => {
      const content = a.technique
        ? ({ kind: 'technique', slug: a.technique.slug, title: a.technique.name } as const)
        : a.program
          ? ({ kind: 'program', slug: a.program.slug, title: a.program.title } as const)
          : null;
      if (!content) return []; // underlying content was deleted

      const myStatus = a.completions[0]?.status ?? 'ASSIGNED';
      // Done is done — drop it off the athlete's list without touching the shared row.
      if (myStatus === 'COMPLETED' || myStatus === 'SKIPPED') return [];

      return [
        {
          id: a.id,
          message: a.message,
          dueAt: a.dueAt?.toISOString() ?? null,
          isOverdue: isOverdue(a.dueAt, myStatus),
          myStatus,
          scope: a.academyId === null ? ('personal' as const) : ('academy' as const),
          coach: {
            displayName: a.coach.profile?.displayName ?? 'Coach',
            avatarUrl: a.coach.profile?.avatarUrl ?? null,
          },
          content,
        } satisfies AthleteAssignment,
      ];
    });
  }

  /**
   * What the coach sees: assignments they or their co-coaches set for this academy, plus how
   * the cohort is doing on each. Completion is counted from AssignmentCompletion rows, so a
   * gym-wide assignment shows real progress ("7 of 24 done") instead of a single flag.
   */
  async listForAcademy(academyId: string, query: CoachAssignmentQuery): Promise<CoachAssignment[]> {
    const assignments = await this.prisma.assignment.findMany({
      where: {
        OR: [
          { academyId },
          {
            // A personal assignment carries no academyId, so it belongs to this academy
            // through its coach's membership.
            athleteId: { not: null },
            coach: {
              memberships: {
                some: { academyId, role: { in: ['OWNER', 'COACH'] }, leftAt: null },
              },
            },
          },
        ],
      },
      orderBy: { id: 'desc' },
      take: 100,
      select: {
        id: true,
        message: true,
        dueAt: true,
        status: true,
        createdAt: true,
        athlete: { select: { id: true, profile: { select: { displayName: true } } } },
        academy: { select: { id: true, name: true } },
        technique: { select: { slug: true, name: true } },
        program: { select: { slug: true, title: true } },
        _count: { select: { completions: { where: { status: 'COMPLETED' } } } },
      },
    });

    // One count for the page rather than a query per row.
    const athleteCount = await this.prisma.academyMembership.count({
      where: { academyId, leftAt: null, role: 'ATHLETE' },
    });

    return assignments.flatMap((a) => {
      const content = a.technique
        ? ({ kind: 'technique', slug: a.technique.slug, title: a.technique.name } as const)
        : a.program
          ? ({ kind: 'program', slug: a.program.slug, title: a.program.title } as const)
          : null;
      if (!content) return [];

      const target =
        a.athlete !== null
          ? ({
              kind: 'athlete',
              userId: a.athlete.id,
              displayName: a.athlete.profile?.displayName ?? 'Athlete',
            } as const)
          : a.academy !== null
            ? ({ kind: 'academy', academyId: a.academy.id, name: a.academy.name } as const)
            : null;
      if (!target) return [];

      const completed = a._count.completions;
      const total = target.kind === 'athlete' ? 1 : athleteCount;

      // Filtering here, not in SQL: "completed" means every assignee is done, which is a
      // comparison between two aggregates rather than a column.
      const isDone = total > 0 && completed >= total;
      if (query.status === 'open' && isDone) return [];
      if (query.status === 'completed' && !isDone) return [];

      return [
        {
          id: a.id,
          message: a.message,
          dueAt: a.dueAt?.toISOString() ?? null,
          createdAt: a.createdAt.toISOString(),
          isOverdue: isOverdue(a.dueAt, isDone ? 'COMPLETED' : a.status),
          target,
          content,
          completion: { completed, total },
        } satisfies CoachAssignment,
      ];
    });
  }

  /**
   * The athlete marks THEIR OWN progress. This writes an AssignmentCompletion row and never
   * the shared Assignment, so one member finishing gym homework does not complete it for all.
   */
  async updateStatus(assignmentId: string, userId: string, status: AssignmentStatus) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      select: { id: true, athleteId: true, academyId: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    const isAssignee =
      assignment.athleteId === userId ||
      (assignment.academyId !== null &&
        (await this.prisma.academyMembership.findUnique({
          where: { academyId_userId: { academyId: assignment.academyId, userId } },
          select: { leftAt: true },
        }))?.leftAt === null);

    if (!isAssignee) throw new ForbiddenException('Not your assignment');

    const completedAt = status === 'COMPLETED' ? new Date() : null;
    const completion = await this.prisma.assignmentCompletion.upsert({
      where: { assignmentId_userId: { assignmentId, userId } },
      create: { assignmentId, userId, status, completedAt },
      update: { status, completedAt },
      select: { status: true, completedAt: true },
    });

    return { assignmentId, status: completion.status, completedAt: completion.completedAt };
  }
}
