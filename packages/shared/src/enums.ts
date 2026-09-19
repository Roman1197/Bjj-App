import { z } from 'zod';

export const AccessTier = z.enum(['FREE', 'PRO', 'ELITE']);
export type AccessTier = z.infer<typeof AccessTier>;

/** Tiers are ordered, not flags: every gate is a single `>=` comparison. */
export const TIER_RANK: Record<AccessTier, number> = { FREE: 0, PRO: 1, ELITE: 2 };

export function tierAtLeast(userTier: AccessTier, required: AccessTier): boolean {
  return TIER_RANK[userTier] >= TIER_RANK[required];
}

/** All tiers at or below the given tier — used to build content-visibility queries. */
export function tiersAtOrBelow(tier: AccessTier): AccessTier[] {
  return AccessTier.options.filter((t) => TIER_RANK[t] <= TIER_RANK[tier]);
}

export const PlatformRole = z.enum(['USER', 'CREATOR', 'ADMIN']);
export type PlatformRole = z.infer<typeof PlatformRole>;

export const AcademyRole = z.enum(['OWNER', 'COACH', 'ATHLETE']);
export type AcademyRole = z.infer<typeof AcademyRole>;

export const TechniqueType = z.enum([
  'SUBMISSION',
  'SWEEP',
  'PASS',
  'ESCAPE',
  'TAKEDOWN',
  'GUARD',
  'CONTROL',
  'TRANSITION',
  'DRILL',
  'CONCEPT',
]);
export type TechniqueType = z.infer<typeof TechniqueType>;

export const Level = z.enum(['FUNDAMENTAL', 'INTERMEDIATE', 'ADVANCED']);
export type Level = z.infer<typeof Level>;

export const Ruleset = z.enum(['GI', 'NOGI', 'BOTH']);
export type Ruleset = z.infer<typeof Ruleset>;

export const Belt = z.enum(['WHITE', 'BLUE', 'PURPLE', 'BROWN', 'BLACK', 'CORAL', 'RED']);
export type Belt = z.infer<typeof Belt>;

export const RelationKind = z.enum([
  'SETUP_FOR',
  'COUNTER_TO',
  'VARIATION_OF',
  'FOLLOW_UP',
  'ESCAPE_FROM',
]);
export type RelationKind = z.infer<typeof RelationKind>;

export const AssignmentStatus = z.enum(['ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']);
export type AssignmentStatus = z.infer<typeof AssignmentStatus>;

export const AttendanceStatus = z.enum(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']);
export type AttendanceStatus = z.infer<typeof AttendanceStatus>;

/** Statuses that count as having trained. LATE still made the class. */
export const ATTENDED_STATUSES: AttendanceStatus[] = ['PRESENT', 'LATE'];

export function countsAsAttended(status: AttendanceStatus | null): boolean {
  return status !== null && ATTENDED_STATUSES.includes(status);
}
