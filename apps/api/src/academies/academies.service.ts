import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';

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
});

export const joinAcademySchema = z.object({ inviteCode: z.string().min(6).max(20).toUpperCase() });

export const changeRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(['COACH', 'ATHLETE']),
});

@Injectable()
export class AcademiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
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

  /** Coach dashboard: roster with progress, so a coach can see who is actually drilling. */
  async roster(academyId: string) {
    const members = await this.prisma.academyMembership.findMany({
      where: { academyId, leftAt: null },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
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
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recent = await this.prisma.trainingSession.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds }, date: { gte: since } },
      _count: { _all: true },
      _sum: { minutes: true },
    });
    const recentByUser = new Map(recent.map((r) => [r.userId, r]));

    return members.map((m) => ({
      userId: m.user.id,
      displayName: m.user.profile?.displayName ?? 'Athlete',
      avatarUrl: m.user.profile?.avatarUrl ?? null,
      belt: m.user.profile?.belt ?? 'WHITE',
      stripes: m.user.profile?.stripes ?? 0,
      role: m.role,
      seatActive: m.seatActive,
      joinedAt: m.joinedAt,
      totalSessions: m.user._count.sessions,
      enrollments: m.user._count.enrollments,
      sessionsLast30Days: recentByUser.get(m.user.id)?._count._all ?? 0,
      minutesLast30Days: recentByUser.get(m.user.id)?._sum.minutes ?? 0,
    }));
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
