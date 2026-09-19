import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AssignmentStatus, CreateAssignmentInput } from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A coach may only assign work to athletes who share an academy where the coach actually
   * coaches. Without this check, any user could assign homework to any other user by id.
   */
  async create(coachId: string, input: CreateAssignmentInput) {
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
  async listForAthlete(userId: string) {
    const memberships = await this.prisma.academyMembership.findMany({
      where: { userId, leftAt: null },
      select: { academyId: true },
    });

    return this.prisma.assignment.findMany({
      where: {
        OR: [
          { athleteId: userId },
          { academyId: { in: memberships.map((m) => m.academyId) } },
        ],
        status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
      },
      orderBy: [{ dueAt: 'asc' }, { id: 'desc' }],
      take: 50,
      select: {
        id: true,
        message: true,
        dueAt: true,
        status: true,
        coach: { select: { profile: { select: { displayName: true, avatarUrl: true } } } },
        program: { select: { slug: true, title: true, coverUrl: true } },
        technique: { select: { slug: true, name: true, type: true } },
      },
    });
  }

  async updateStatus(assignmentId: string, userId: string, status: AssignmentStatus) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      select: { id: true, athleteId: true, academyId: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    // Gym-wide assignments have no athleteId; anyone in that gym may mark their own copy.
    if (assignment.athleteId && assignment.athleteId !== userId) {
      throw new ForbiddenException('Not your assignment');
    }

    return this.prisma.assignment.update({
      where: { id: assignmentId },
      data: { status, completedAt: status === 'COMPLETED' ? new Date() : null },
      select: { id: true, status: true, completedAt: true },
    });
  }
}
