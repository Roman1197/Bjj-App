import { tierAtLeast, tiersAtOrBelow, type AccessTier } from '@bjj/shared';
import type { Prisma } from '@prisma/client';

/**
 * Content release rules live here and nowhere else. Every list/detail query composes these,
 * so no endpoint can accidentally leak an unpublished drop.
 *
 *   visible  = published, OR inside an early-access window (announced to everyone)
 *   playable = visible AND tier >= accessTier AND (published OR tier >= earlyAccessTier)
 *
 * Note that visibility does NOT depend on tier. An early-access window is a marketing window:
 * setting `earlyAccessFrom` announces the drop to the whole audience so lower tiers see it
 * locked with a countdown ("unlocks in 6 days — or get it now with Elite"), which is the
 * scarcity mechanic in docs/MONETIZATION.md. Only the early-access tier can play it before
 * `publishedAt`. Content with a future `publishedAt` and NO `earlyAccessFrom` stays fully
 * hidden, so scheduling a release privately is still the default.
 */
export interface ReleaseFields {
  accessTier: AccessTier;
  publishedAt: Date | null;
  earlyAccessFrom: Date | null;
  earlyAccessTier: AccessTier;
}

/** Prisma `where` fragment restricting a result set to content the audience may see at all. */
export function visibleWhere(now: Date = new Date()): Prisma.TechniqueWhereInput {
  return {
    status: 'PUBLISHED',
    deletedAt: null,
    OR: [{ publishedAt: { lte: now } }, { earlyAccessFrom: { not: null, lte: now } }],
  };
}

/** Same rule for programs (no soft delete on programs). */
export function visibleProgramWhere(now: Date = new Date()): Prisma.ProgramWhereInput {
  return {
    status: 'PUBLISHED',
    OR: [{ publishedAt: { lte: now } }, { earlyAccessFrom: { not: null, lte: now } }],
  };
}

/**
 * `where` fragment for content this tier can actually PLAY. Mirrors isPlayable, and is meant to
 * be AND-ed with visibleWhere: when a row is visible but unpublished, visibility already proved
 * its early-access window is open, so only the tier comparison is left here.
 */
export function playableWhere(
  tier: AccessTier,
  now: Date = new Date(),
): Prisma.TechniqueWhereInput {
  const allowed = tiersAtOrBelow(tier);
  return {
    accessTier: { in: allowed },
    OR: [{ publishedAt: { lte: now } }, { earlyAccessTier: { in: allowed } }],
  };
}

export function isVisible(content: ReleaseFields, now: Date = new Date()): boolean {
  if (content.publishedAt !== null && content.publishedAt <= now) return true;
  return content.earlyAccessFrom !== null && content.earlyAccessFrom <= now;
}

export function isPlayable(
  content: ReleaseFields,
  tier: AccessTier,
  now: Date = new Date(),
): boolean {
  if (!isVisible(content, now)) return false;
  if (!tierAtLeast(tier, content.accessTier)) return false;

  const published = content.publishedAt !== null && content.publishedAt <= now;
  // Before publication only the early-access tier gets in — that is what Elite is buying.
  return published || tierAtLeast(tier, content.earlyAccessTier);
}

/**
 * Access to content the user may also have bought outright.
 *
 * A one-off purchase satisfies the *tier* requirement but NOT the release clock: an
 * early-access window is what a subscription tier is buying, so a program buyer still waits
 * for publication like everyone else. Every program gate goes through this, so the window
 * cannot be bypassed by an endpoint that only compares tiers.
 */
export function isPlayableWithPurchase(
  content: ReleaseFields,
  tier: AccessTier,
  purchased: boolean,
  now: Date = new Date(),
): boolean {
  if (!isVisible(content, now)) return false;
  if (!purchased && !tierAtLeast(tier, content.accessTier)) return false;

  const published = content.publishedAt !== null && content.publishedAt <= now;
  return published || tierAtLeast(tier, content.earlyAccessTier);
}

/**
 * When an item is listed but locked, tell the client *when* it opens, so the UI can show a
 * countdown. Returns null when the block is the tier rather than the clock: no amount of
 * waiting helps, so the app shows the paywall instead.
 */
export function unlocksAt(
  content: ReleaseFields,
  tier: AccessTier,
  now: Date = new Date(),
): string | null {
  if (isPlayable(content, tier, now)) return null;
  if (!tierAtLeast(tier, content.accessTier)) return null; // gated by tier, not by time
  return content.publishedAt !== null && content.publishedAt > now
    ? content.publishedAt.toISOString()
    : null;
}
