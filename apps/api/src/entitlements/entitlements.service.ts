import { Inject, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import {
  TIER_RANK,
  tierAtLeast,
  type AccessTier,
  type EntitlementSummary,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { REDIS } from '../common/redis/redis.module';

const CACHE_TTL_SECONDS = 60;
const cacheKey = (userId: string) => `ent:v1:${userId}`;

/**
 * The single source of truth for "what can this user open".
 *
 * Effective tier is derived from the Entitlement table, which every payment source
 * (App Store, Play, Stripe, gym seat, staff grant, promo) writes into. Nothing here reads a
 * client-supplied claim, and the JWT deliberately carries no tier — a refund or cancellation
 * takes effect within CACHE_TTL_SECONDS instead of at the next token refresh.
 */
@Injectable()
export class EntitlementsService {
  private readonly logger = new Logger(EntitlementsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async summarize(userId: string): Promise<EntitlementSummary> {
    const cached = await this.readCache(userId);
    if (cached) return cached;

    const now = new Date();
    const [user, rows] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
      this.prisma.entitlement.findMany({
        where: {
          userId,
          revokedAt: null,
          startsAt: { lte: now },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          tier: true,
          source: true,
          programId: true,
          expiresAt: true,
        },
      }),
    ]);

    const accountRows = rows.filter((r) => r.programId === null);
    const best = accountRows.reduce<(typeof accountRows)[number] | null>(
      (acc, row) => (acc === null || TIER_RANK[row.tier] > TIER_RANK[acc.tier] ? row : acc),
      null,
    );

    // Staff and creators get full access so they can review their own content.
    const staffTier: AccessTier | null =
      user?.role === 'ADMIN' || user?.role === 'CREATOR' ? 'ELITE' : null;

    const summary: EntitlementSummary = {
      tier: staffTier ?? best?.tier ?? 'FREE',
      expiresAt: staffTier ? null : (best?.expiresAt?.toISOString() ?? null),
      inGracePeriod: await this.isInGracePeriod(userId, now),
      unlockedProgramIds: rows.flatMap((r) => (r.programId ? [r.programId] : [])),
      source: staffTier ? 'STAFF_GRANT' : (best?.source ?? 'NONE'),
    };

    await this.writeCache(userId, summary);
    return summary;
  }

  async effectiveTier(userId: string | null): Promise<AccessTier> {
    if (!userId) return 'FREE';
    return (await this.summarize(userId)).tier;
  }

  /** Account tier OR a one-off purchase of this specific program. */
  async canAccessProgram(userId: string | null, programId: string, required: AccessTier): Promise<boolean> {
    if (!userId) return required === 'FREE';
    const summary = await this.summarize(userId);
    return tierAtLeast(summary.tier, required) || summary.unlockedProgramIds.includes(programId);
  }

  /** Call from every webhook handler and admin grant — stale entitlements are support tickets. */
  async invalidate(userId: string): Promise<void> {
    await this.redis.del(cacheKey(userId));
  }

  async invalidateMany(userIds: string[]): Promise<void> {
    if (userIds.length === 0) return;
    await this.redis.del(...userIds.map(cacheKey));
  }

  private async isInGracePeriod(userId: string, now: Date): Promise<boolean> {
    const count = await this.prisma.subscription.count({
      where: { userId, status: 'GRACE_PERIOD', gracePeriodEndsAt: { gt: now } },
    });
    return count > 0;
  }

  private async readCache(userId: string): Promise<EntitlementSummary | null> {
    try {
      const raw = await this.redis.get(cacheKey(userId));
      return raw ? (JSON.parse(raw) as EntitlementSummary) : null;
    } catch (error) {
      // A cache outage must never lock a paying customer out — fall through to Postgres.
      this.logger.warn(`Entitlement cache read failed: ${String(error)}`);
      return null;
    }
  }

  private async writeCache(userId: string, summary: EntitlementSummary): Promise<void> {
    try {
      await this.redis.set(cacheKey(userId), JSON.stringify(summary), 'EX', CACHE_TTL_SECONDS);
    } catch (error) {
      this.logger.warn(`Entitlement cache write failed: ${String(error)}`);
    }
  }
}
