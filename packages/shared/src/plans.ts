import { z } from 'zod';
import { AccessTier, Belt, Ruleset, TechniqueType } from './enums.js';

/*
 * The training engine: timed exercises (warm-ups, mobility, drills) and the sessions and
 * multi-week cycles generated from them and the technique library. docs/TRAINING-ENGINE.md
 * explains the generator and where the paywall sits.
 */

export const DrillCategory = z.enum([
  'WARMUP',
  'MOBILITY',
  'SOLO_MOVEMENT',
  'PARTNER_DRILL',
  'SITUATIONAL',
  'COOLDOWN',
]);
export type DrillCategory = z.infer<typeof DrillCategory>;

export const DrillMode = z.enum(['SOLO', 'PARTNER']);
export type DrillMode = z.infer<typeof DrillMode>;

export const PlanPhase = z.enum(['WARMUP', 'TECHNIQUE', 'SITUATIONAL', 'COOLDOWN']);
export type PlanPhase = z.infer<typeof PlanPhase>;

export const PlanKind = z.enum(['SESSION', 'CYCLE']);
export type PlanKind = z.infer<typeof PlanKind>;

/**
 * What a session is for. POSITION needs `positionSlug`; the others pick their own positions.
 */
export const PlanGoal = z.enum([
  'POSITION',
  'GENERAL',
  'ESCAPES',
  'SUBMISSIONS',
  'TAKEDOWN_DEFENSE',
  'COMPETITION_PREP',
]);
export type PlanGoal = z.infer<typeof PlanGoal>;

/** The session lengths the builder offers. */
export const SESSION_MINUTES = [15, 30, 45, 60, 90] as const;
export const sessionMinutes = z.literal(SESSION_MINUTES);

/** Families a warm-up can be linked to, matching Position.family. */
export const POSITION_FAMILIES = ['guard', 'top', 'back', 'standing'] as const;

/** Seconds an exercise takes: every round's work (both sides if per side) and rest. */
export function drillSeconds(d: {
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  perSide: boolean;
}): number {
  return d.rounds * (d.workSeconds * (d.perSide ? 2 : 1) + d.restSeconds);
}

// ───────────────────────────── Exercise catalog ─────────────────────────────

export const trainingDrillQuerySchema = z.object({
  category: DrillCategory.optional(),
  mode: DrillMode.optional(),
  ruleset: Ruleset.optional(),
  /** exercises linked to this position, its family, or to nothing in particular */
  positionSlug: z.string().max(60).optional(),
  /** only the exercises written for this technique */
  techniqueSlug: z.string().max(140).optional(),
});
export type TrainingDrillQuery = z.infer<typeof trainingDrillQuerySchema>;

export interface TrainingDrillItem {
  id: string;
  slug: string;
  name: string;
  category: DrillCategory;
  mode: DrillMode;
  ruleset: Ruleset;
  minBelt: Belt;
  intensity: number;
  summary: string | null;
  cues: string[];
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  perSide: boolean;
  totalSeconds: number;
  /** `Drill.slug` of an animation, when there is one */
  animationSlug: string | null;
  positions: string[];
  families: string[];
  /** slugs of the techniques it prepares for */
  techniques: string[];
  accessTier: AccessTier;
  isPlayable: boolean;
  unlocksAt: string | null;
}

// ───────────────────────────── Generator input ─────────────────────────────

const generateBase = z.object({
  goal: PlanGoal.default('GENERAL'),
  positionSlug: z.string().max(60).optional(),
  minutes: sessionMinutes.default(60),
  mode: DrillMode.default('PARTNER'),
  ruleset: Ruleset.default('BOTH'),
  /** same seed + same library = same plan; the app sends a new one for "regenerate" */
  seed: z.number().int().min(0).max(2_147_483_647).optional(),
});

const needsPosition = (v: { goal: PlanGoal; positionSlug?: string | undefined }) =>
  v.goal !== 'POSITION' || Boolean(v.positionSlug);
const positionMessage = { message: 'A POSITION session needs positionSlug' };

export const generateSessionSchema = generateBase.refine(needsPosition, positionMessage);
export type GenerateSessionInput = z.infer<typeof generateSessionSchema>;

export const generateCycleSchema = generateBase
  .extend({
    weeks: z.number().int().min(2).max(12).default(4),
    sessionsPerWeek: z.number().int().min(1).max(6).default(3),
  })
  .refine(needsPosition, positionMessage);
export type GenerateCycleInput = z.infer<typeof generateCycleSchema>;

// ───────────────────────────── Plans as the app sees them ─────────────────────────────

export interface PlanBlockView {
  phase: PlanPhase;
  /** a library exercise, a library technique, or a block the generator wrote itself */
  kind: 'drill' | 'technique' | 'custom';
  /** slug of the exercise or technique; null for a custom block */
  slug: string | null;
  title: string;
  /** the block's whole length */
  seconds: number;
  rounds: number;
  /** timer settings for one round; for a technique, work = drilling time per round */
  workSeconds: number;
  restSeconds: number;
  perSide: boolean;
  reps: number | null;
  note: string | null;
  techniqueType: TechniqueType | null;
  animationSlug: string | null;
  accessTier: AccessTier;
  /** false: show it locked, with the paywall one tap away */
  isPlayable: boolean;
}

export interface PlanSessionView {
  id: string | null;
  week: number;
  day: number;
  title: string;
  minutes: number;
  completedAt: string | null;
  blocks: PlanBlockView[];
}

export interface PlanView {
  /** null for a generated preview that has not been saved */
  id: string | null;
  title: string;
  kind: PlanKind;
  goal: PlanGoal;
  position: { slug: string; name: string } | null;
  minutes: number;
  weeks: number;
  sessionsPerWeek: number;
  mode: DrillMode;
  ruleset: Ruleset;
  belt: Belt;
  seed: number;
  createdAt: string | null;
  sessions: PlanSessionView[];
  /** blocks in this plan the caller cannot open on their tier */
  lockedBlocks: number;
}

export interface PlanListItem {
  id: string;
  title: string;
  kind: PlanKind;
  goal: PlanGoal;
  minutes: number;
  weeks: number;
  sessionsTotal: number;
  sessionsDone: number;
  createdAt: string;
}

// ───────────────────────────── Saving and completing ─────────────────────────────

const planBlockInput = z.object({
  phase: PlanPhase,
  kind: z.enum(['drill', 'technique', 'custom']),
  slug: z.string().max(140).nullable().default(null),
  title: z.string().min(1).max(160).trim(),
  seconds: z
    .number()
    .int()
    .min(10)
    .max(3 * 3600),
  rounds: z.number().int().min(1).max(50).default(1),
  reps: z.number().int().min(0).max(1000).nullable().default(null),
  note: z.string().max(500).nullable().default(null),
});

/**
 * Saving takes the plan the user previewed (and maybe edited) as it is. Regenerating it from
 * the seed would not do: recent training changes what the generator picks.
 */
export const savePlanSchema = z
  .object({
    title: z.string().min(1).max(120).trim(),
    kind: PlanKind,
    goal: PlanGoal,
    positionSlug: z.string().max(60).nullable().default(null),
    minutes: z.number().int().min(5).max(240),
    weeks: z.number().int().min(1).max(12).default(1),
    sessionsPerWeek: z.number().int().min(1).max(6).default(1),
    mode: DrillMode,
    ruleset: Ruleset,
    seed: z.number().int().min(0).max(2_147_483_647).default(0),
    sessions: z
      .array(
        z.object({
          week: z.number().int().min(1).max(12).default(1),
          day: z.number().int().min(1).max(7).default(1),
          title: z.string().min(1).max(120).trim(),
          minutes: z.number().int().min(5).max(240),
          blocks: z.array(planBlockInput).min(1).max(40),
        }),
      )
      .min(1)
      .max(72),
  })
  .refine((v) => v.kind === 'CYCLE' || v.sessions.length === 1, {
    message: 'A SESSION plan holds exactly one session',
  });
export type SavePlanInput = z.infer<typeof savePlanSchema>;

export const completePlanSessionSchema = z.object({
  date: z.iso.datetime().optional(),
  intensity: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(2000).optional(),
});
export type CompletePlanSessionInput = z.infer<typeof completePlanSessionSchema>;
