import { tierAtLeast, tiersAtOrBelow, type AccessTier } from '@bjj/shared';
import type { Prisma } from '@prisma/client';

/**
 * Content release rules live here and nowhere else. Every list/detail query composes these,
 * so no endpoint can accidentally leak an unpublished drop or an early-access item.
 *
 *   visible  = published, or inside an early-access window the user's tier opens
 *   playable = visible AND tier >= accessTier
 */
export interface ReleaseFields {
  accessTier: AccessTier;
  publishedAt: Date | null;
  earlyAccessFrom: Date | null;
  earlyAccessTier: AccessTier;
}

/** Prisma `where` fragment restricting a result set to what this tier may see. */
export function visibleWhere(tier: AccessTier, now: Date = new Date()): Prisma.TechniqueWhereInput {
  return {
    status: 'PUBLISHED',
    deletedAt: null,
    OR: [
      { publishedAt: { lte: now } },
      {
        AND: [
          { earlyAccessFrom: { not: null, lte: now } },
          { earlyAccessTier: { in: tiersAtOrBelow(tier) } },
        ],
      },
    ],
  };
}

/** Same rule for programs (no soft delete on programs). */
export function visibleProgramWhere(
  tier: AccessTier,
  now: Date = new Date(),
): Prisma.ProgramWhereInput {
  return {
    status: 'PUBLISHED',
    OR: [
      { publishedAt: { lte: now } },
      {
        AND: [
          { earlyAccessFrom: { not: null, lte: now } },
          { earlyAccessTier: { in: tiersAtOrBelow(tier) } },
        ],
      },
    ],
  };
}

export function isVisible(content: ReleaseFields, tier: AccessTier, now: Date = new Date()): boolean {
  if (content.publishedAt && content.publishedAt <= now) return true;
  if (content.earlyAccessFrom && content.earlyAccessFrom <= now) {
    return tierAtLeast(tier, content.earlyAccessTier);
  }
  return false;
}

export function isPlayable(content: ReleaseFields, tier: AccessTier, now: Date = new Date()): boolean {
  return isVisible(content, tier, now) && tierAtLeast(tier, content.accessTier);
}

/**
 * When an item is listed but locked, tell the client *when* it opens.
 * A countdown converts far better than a bare padlock.
 */
export function unlocksAt(content: ReleaseFields, tier: AccessTier, now: Date = new Date()): string | null {
  if (isPlayable(content, tier, now)) return null;
  if (!tierAtLeast(tier, content.accessTier)) return null; // gated by tier, not by time
  return content.publishedAt && content.publishedAt > now ? content.publishedAt.toISOString() : null;
}
