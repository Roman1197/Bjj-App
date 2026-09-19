import { z } from 'zod';
import { AccessTier, Level, RelationKind, Ruleset, TechniqueType } from './enums.js';
import { booleanQuery, cursorQuerySchema } from './pagination.js';

export const techniqueQuerySchema = cursorQuerySchema.extend({
  q: z.string().max(100).trim().optional(),
  type: TechniqueType.optional(),
  positionSlug: z.string().max(60).optional(),
  level: Level.optional(),
  ruleset: Ruleset.optional(),
  tag: z.string().max(60).optional(),
  academyId: z.uuid().optional(),
  /** only items the caller can actually play right now */
  playableOnly: booleanQuery.default(false),
  sort: z.enum(['newest', 'popular', 'alphabetical']).default('newest'),
});
export type TechniqueQuery = z.infer<typeof techniqueQuerySchema>;

/** List projection — thin on purpose; the catalog screen renders thousands of these. */
export interface TechniqueListItem {
  id: string;
  slug: string;
  name: string;
  type: TechniqueType;
  level: Level;
  ruleset: Ruleset;
  position: { slug: string; name: string } | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  accessTier: AccessTier;
  /** false → show the lock badge and the preview clip, never a raw playback URL */
  isPlayable: boolean;
  /** set while the item is in an early-access window the caller cannot open yet */
  unlocksAt: string | null;
}

export interface TechniqueDetail extends TechniqueListItem {
  summary: string | null;
  body: string | null;
  keyDetails: string[];
  commonMistakes: string[];
  aliases: string[];
  tags: Array<{ slug: string; name: string }>;
  author: { id: string; displayName: string; avatarUrl: string | null } | null;
  related: Array<{
    kind: RelationKind;
    technique: Pick<TechniqueListItem, 'id' | 'slug' | 'name' | 'type' | 'isPlayable'>;
  }>;
  videoId: string | null;
  previewUrl: string | null;
}

export const upsertTechniqueSchema = z.object({
  name: z.string().min(2).max(120).trim(),
  slug: z
    .string()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case only'),
  type: TechniqueType,
  level: Level.default('FUNDAMENTAL'),
  ruleset: Ruleset.default('BOTH'),
  positionId: z.uuid().nullish(),
  videoId: z.uuid().nullish(),
  summary: z.string().max(500).nullish(),
  body: z.string().max(20_000).nullish(),
  aliases: z.array(z.string().max(80)).max(10).default([]),
  keyDetails: z.array(z.string().max(300)).max(20).default([]),
  commonMistakes: z.array(z.string().max(300)).max(20).default([]),
  tagIds: z.array(z.uuid()).max(20).default([]),
  accessTier: AccessTier.default('FREE'),
  publishedAt: z.iso.datetime().nullish(),
  earlyAccessFrom: z.iso.datetime().nullish(),
  earlyAccessTier: AccessTier.default('ELITE'),
});
export type UpsertTechniqueInput = z.infer<typeof upsertTechniqueSchema>;

/** Program list projection — what the browse grid and the coach's assign picker render. */
export interface ProgramListItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  level: Level;
  ruleset: Ruleset;
  accessTier: AccessTier;
  moduleCount: number;
  coach: string | null;
  isUnlocked: boolean;
  unlocksAt: string | null;
}

/** One lesson inside a program. Locked lessons keep their title but lose the coaching notes. */
export interface ProgramLesson {
  id: string;
  title: string;
  drillReps: number | null;
  drillMinutes: number | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  technique: { slug: string; name: string; type: TechniqueType } | null;
  videoId: string | null;
  isUnlocked: boolean;
  /** A free sample inside a paid program — playable by anyone, and the main upgrade hook. */
  isPreview: boolean;
  notes: string | null;
  isCompleted: boolean;
}

/** Named ...View to avoid shadowing Prisma's ProgramModule model inside the API. */
export interface ProgramModuleView {
  id: string;
  title: string;
  summary: string | null;
  lessons: ProgramLesson[];
}

export interface ProgramDetail {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverUrl: string | null;
  level: Level;
  ruleset: Ruleset;
  accessTier: AccessTier;
  isUnlocked: boolean;
  unlocksAt: string | null;
  /** Set when the program can also be bought outright, separate from a subscription. */
  standaloneSku: string | null;
  coach: { id: string; displayName: string; avatarUrl: string | null } | null;
  enrollment: {
    startedAt: string;
    completedAt: string | null;
    lastLessonId: string | null;
  } | null;
  modules: ProgramModuleView[];
}

/** Flat progress figures the UI shows without walking the module tree itself. */
export function programProgress(program: ProgramDetail): {
  completed: number;
  total: number;
  ratio: number;
} {
  const lessons = program.modules.flatMap((m) => m.lessons);
  const completed = lessons.filter((l) => l.isCompleted).length;
  return {
    completed,
    total: lessons.length,
    ratio: lessons.length > 0 ? completed / lessons.length : 0,
  };
}

/**
 * The lesson a "Continue" button should open: the first one not yet completed that the user
 * can actually play. Falls back to the first playable lesson, so the button is never dead.
 */
export function nextLesson(program: ProgramDetail): ProgramLesson | null {
  const playable = program.modules.flatMap((m) => m.lessons).filter((l) => l.isUnlocked);
  return playable.find((l) => !l.isCompleted) ?? playable[0] ?? null;
}
