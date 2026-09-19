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
