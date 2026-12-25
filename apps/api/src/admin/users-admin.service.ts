import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  TIER_RANK,
  type AccessTier,
  type AdminAcademyRow,
  type AdminAuditEntry,
  type AdminPage,
  type AdminUserDetail,
  type AdminUserQuery,
  type AdminUserRow,
  type AuditQuery,
  type GrantInput,
  type PlatformRole,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { AuditService } from './audit.service';

const userSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  lastLoginAt: true,
  profile: { select: { displayName: true, belt: true, stripes: true } },
} satisfies Prisma.UserSelect;

type UserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>;

/**
 * A list's plan column: the best account-wide grant in force, ELITE for staff. The detail view
 * asks EntitlementsService for the exact answer (grace periods included).
 */
export function listTier(role: string, grants: Array<{ tier: AccessTier }>): AccessTier {
  if (role === 'ADMIN' || role === 'CREATOR') return 'ELITE';
  return grants.reduce<AccessTier>(
    (best, g) => (TIER_RANK[g.tier] > TIER_RANK[best] ? g.tier : best),
    'FREE',
  );
}

@Injectable()
export class UsersAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly entitlements: EntitlementsService,
  ) {}

  private activeGrants(now = new Date()): Prisma.EntitlementWhereInput {
    return {
      revokedAt: null,
      programId: null,
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    };
  }

  async list(query: AdminUserQuery): Promise<AdminPage<AdminUserRow>> {
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.q
        ? {
            OR: [
              { email: { contains: query.q, mode: 'insensitive' } },
              { profile: { displayName: { contains: query.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          ...userSelect,
          entitlements: { where: this.activeGrants(), select: { tier: true } },
        },
      }),
    ]);
    return {
      items: rows.map((u) => this.toRow(u, listTier(u.role, u.entitlements))),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(id: string): Promise<AdminUserDetail> {
    const u = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...userSelect,
        entitlements: { orderBy: { createdAt: 'desc' }, take: 50 },
        memberships: {
          where: { leftAt: null },
          select: { role: true, academy: { select: { id: true, name: true } } },
        },
        _count: { select: { sessions: true } },
        sessions: { orderBy: { date: 'desc' }, take: 1, select: { date: true } },
      },
    });
    if (!u) throw new NotFoundException('User not found');
    const summary = await this.entitlements.summarize(id);
    return {
      ...this.toRow(u, summary.tier),
      stripes: u.profile?.stripes ?? 0,
      entitlements: u.entitlements.map((e) => ({
        id: e.id,
        tier: e.tier,
        source: e.source,
        programId: e.programId,
        startsAt: e.startsAt.toISOString(),
        expiresAt: e.expiresAt?.toISOString() ?? null,
        revokedAt: e.revokedAt?.toISOString() ?? null,
      })),
      academies: u.memberships.map((m) => ({
        id: m.academy.id,
        name: m.academy.name,
        role: m.role,
      })),
      sessionsLogged: u._count.sessions,
      lastSessionAt: u.sessions[0]?.date.toISOString() ?? null,
    };
  }

  async setRole(actorId: string, id: string, role: PlatformRole): Promise<AdminUserDetail> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === 'ADMIN' && role !== 'ADMIN') {
      if (id === actorId) throw new BadRequestException('You cannot remove your own admin role');
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
      if (admins <= 1) throw new BadRequestException('This is the last admin');
    }
    await this.prisma.user.update({ where: { id }, data: { role } });
    // The role travels in the access token: end the sessions so the next one carries the new
    // role, and drop the cached plan, which depends on it.
    await this.endSessions(id);
    await this.entitlements.invalidate(id);
    await this.audit.record(actorId, 'user.role', `user:${id}`, { from: user.role, to: role });
    return this.get(id);
  }

  async setActive(actorId: string, id: string, isActive: boolean): Promise<AdminUserDetail> {
    if (id === actorId && !isActive) throw new BadRequestException('You cannot suspend yourself');
    const result = await this.prisma.user.updateMany({ where: { id }, data: { isActive } });
    if (result.count === 0) throw new NotFoundException('User not found');
    if (!isActive) await this.endSessions(id);
    await this.audit.record(actorId, isActive ? 'user.reactivate' : 'user.suspend', `user:${id}`);
    return this.get(id);
  }

  /** A staff grant: a plan given by hand, for coaches, testers or support. */
  async grant(actorId: string, id: string, input: GrantInput): Promise<AdminUserDetail> {
    const exists = await this.prisma.user.count({ where: { id } });
    if (!exists) throw new NotFoundException('User not found');
    if (input.expiresAt && new Date(input.expiresAt) <= new Date()) {
      throw new BadRequestException('The end date has already passed');
    }
    const e = await this.prisma.entitlement.create({
      data: {
        userId: id,
        tier: input.tier,
        source: 'STAFF_GRANT',
        sourceRef: `admin:${actorId}`,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });
    await this.entitlements.invalidate(id);
    await this.audit.record(actorId, 'entitlement.grant', `user:${id}`, {
      entitlementId: e.id,
      tier: input.tier,
      expiresAt: input.expiresAt,
    });
    return this.get(id);
  }

  async revokeGrant(actorId: string, id: string, entitlementId: string): Promise<AdminUserDetail> {
    const result = await this.prisma.entitlement.updateMany({
      where: { id: entitlementId, userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundException('No active grant with that id');
    await this.entitlements.invalidate(id);
    await this.audit.record(actorId, 'entitlement.revoke', `user:${id}`, { entitlementId });
    return this.get(id);
  }

  private async endSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private toRow(u: UserRow, tier: AccessTier): AdminUserRow {
    return {
      id: u.id,
      email: u.email,
      displayName: u.profile?.displayName ?? u.email,
      role: u.role,
      belt: u.profile?.belt ?? 'WHITE',
      tier,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    };
  }

  // ───────────────────────────── Academies ─────────────────────────────

  async academies(): Promise<AdminAcademyRow[]> {
    const rows = await this.prisma.academy.findMany({
      orderBy: { name: 'asc' },
      include: {
        memberships: { where: { leftAt: null }, select: { role: true } },
        _count: { select: { classes: true } },
      },
    });
    return rows.map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug,
      city: a.city,
      timezone: a.timezone,
      members: a.memberships.length,
      coaches: a.memberships.filter((m) => m.role !== 'ATHLETE').length,
      classesHeld: a._count.classes,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  // ───────────────────────────── Audit log ─────────────────────────────

  async auditLog(query: AuditQuery): Promise<AdminPage<AdminAuditEntry>> {
    const where: Prisma.AuditLogWhereInput = query.action
      ? { action: { startsWith: query.action } }
      : {};
    const [total, rows] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: { actor: { select: { id: true, email: true } } },
      }),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        action: r.action,
        subject: r.subject,
        actor: r.actor,
        metadata: r.metadata,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
}
