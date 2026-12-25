import { z } from 'zod';
import {
  AccessTier,
  Belt,
  Level,
  PlatformRole,
  RelationKind,
  Ruleset,
  TechniqueType,
} from './enums.js';
import { upsertTechniqueSchema } from './catalog.js';

/*
 * The admin site's contract: everything under /v1/admin. Only platform admins reach these
 * routes, and every write is recorded in the audit log.
 */

export const ContentStatus = z.enum(['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED']);
export type ContentStatus = z.infer<typeof ContentStatus>;

/** The languages content is translated into. English is the source, so it is not listed. */
export const ContentLocale = z.enum(['pt', 'es', 'ru', 'he']);
export type ContentLocale = z.infer<typeof ContentLocale>;

const slug = z
  .string()
  .min(2)
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case only');

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .trim()
    .nullish()
    .transform((v) => (v ? v : null));

// ───────────────────────────── Overview ─────────────────────────────

export interface AdminStats {
  users: number;
  admins: number;
  academies: number;
  techniques: Record<ContentStatus, number>;
  programs: Record<ContentStatus, number>;
  drills: number;
  positions: number;
  /** Source texts with no translation, per language. */
  missingTranslations: Record<ContentLocale, number>;
  translatable: number;
}

// ───────────────────────────── Techniques ────────────────────────────

export const adminListQuerySchema = z.object({
  q: z.string().max(100).trim().optional(),
  status: ContentStatus.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;

export interface AdminPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminTechniqueRow {
  id: string;
  slug: string;
  name: string;
  type: TechniqueType;
  level: Level;
  accessTier: AccessTier;
  status: ContentStatus;
  position: { id: string; name: string } | null;
  hasDrill: boolean;
  updatedAt: string;
}

export interface AdminTechnique extends AdminTechniqueRow {
  ruleset: Ruleset;
  summary: string | null;
  body: string | null;
  aliases: string[];
  keyDetails: string[];
  commonMistakes: string[];
  videoId: string | null;
  tagIds: string[];
  publishedAt: string | null;
  earlyAccessFrom: string | null;
  earlyAccessTier: AccessTier;
  relations: Array<{
    id: string;
    kind: RelationKind;
    to: { id: string; slug: string; name: string };
    note: string | null;
  }>;
}

/** The catalog's upsert schema plus the publishing state the admin controls. */
export const adminTechniqueSchema = upsertTechniqueSchema.extend({
  status: ContentStatus.default('DRAFT'),
});
export type AdminTechniqueInput = z.infer<typeof adminTechniqueSchema>;

export const relationInputSchema = z.object({
  toId: z.uuid(),
  kind: RelationKind,
  note: optionalText(300),
});
export type RelationInput = z.infer<typeof relationInputSchema>;

// ───────────────────────────── Positions and tags ─────────────────────

export const positionInputSchema = z.object({
  slug,
  name: z.string().min(2).max(80).trim(),
  description: optionalText(500),
  family: z.enum(['guard', 'top', 'standing', 'back']),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
});
export type PositionInput = z.infer<typeof positionInputSchema>;

export interface AdminPosition extends PositionInput {
  id: string;
  techniqueCount: number;
}

export const tagInputSchema = z.object({
  slug,
  name: z.string().min(1).max(60).trim(),
  kind: z
    .enum(['general', 'competition', 'bodytype', 'style', 'belt', 'source'])
    .default('general'),
});
export type TagInput = z.infer<typeof tagInputSchema>;

export interface AdminTag extends TagInput {
  id: string;
  techniqueCount: number;
}

// ───────────────────────────── Programs ──────────────────────────────

export const programInputSchema = z.object({
  slug,
  title: z.string().min(2).max(120).trim(),
  subtitle: optionalText(200),
  description: optionalText(2000),
  coverUrl: z
    .url()
    .max(500)
    .nullish()
    .transform((v) => v ?? null),
  level: Level.default('FUNDAMENTAL'),
  ruleset: Ruleset.default('BOTH'),
  accessTier: AccessTier.default('PRO'),
  status: ContentStatus.default('DRAFT'),
  earlyAccessFrom: z.iso
    .datetime()
    .nullish()
    .transform((v) => v ?? null),
  earlyAccessTier: AccessTier.default('ELITE'),
});
export type ProgramInput = z.infer<typeof programInputSchema>;

export const moduleInputSchema = z.object({
  title: z.string().min(1).max(120).trim(),
  summary: optionalText(500),
});
export type ModuleInput = z.infer<typeof moduleInputSchema>;

export const lessonInputSchema = z.object({
  title: z.string().min(1).max(120).trim(),
  notes: optionalText(2000),
  drillReps: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .nullish()
    .transform((v) => v ?? null),
  drillMinutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(600)
    .nullish()
    .transform((v) => v ?? null),
  isPreview: z.boolean().default(false),
  techniqueId: z
    .uuid()
    .nullish()
    .transform((v) => v ?? null),
});
export type LessonInput = z.infer<typeof lessonInputSchema>;

/** A new order for a program's modules or a module's lessons: every id, in order. */
export const reorderSchema = z.object({ ids: z.array(z.uuid()).min(1).max(200) });
export type ReorderInput = z.infer<typeof reorderSchema>;

export interface AdminProgramRow {
  id: string;
  slug: string;
  title: string;
  accessTier: AccessTier;
  status: ContentStatus;
  level: Level;
  moduleCount: number;
  lessonCount: number;
  enrolled: number;
  updatedAt: string;
}

export interface AdminLesson extends LessonInput {
  id: string;
  technique: { id: string; slug: string; name: string } | null;
}

export interface AdminModule extends ModuleInput {
  id: string;
  lessons: AdminLesson[];
}

export interface AdminProgram extends ProgramInput {
  id: string;
  publishedAt: string | null;
  updatedAt: string;
  modules: AdminModule[];
}

// ───────────────────────────── Drills ────────────────────────────────

const point = z.tuple([z.number().min(-100).max(300), z.number().min(-100).max(300)]);
/** A limb: [first, second] angles in degrees, or a point for the hand or foot to reach. */
const limb = z.union([
  z.tuple([z.number(), z.number()]),
  z.object({ to: point, bend: z.union([z.literal(1), z.literal(-1)]).optional() }),
]);
const figure = z
  .object({
    hip: point.optional(),
    torso: z.number().optional(),
    neck: point.optional(),
    head: z.number().optional(),
    armN: limb.optional(),
    armF: limb.optional(),
    legN: limb.optional(),
    legF: limb.optional(),
  })
  .strict();

/** A base pose. No `b` makes it solo: an exercise done alone, with no partner. */
export const drillPoseSchema = z
  .object({ front: z.enum(['a', 'b']).optional(), a: figure, b: figure.optional() })
  .strict();
export type DrillPose = z.infer<typeof drillPoseSchema>;

export const drillStepSchema = z
  .object({
    from: z.string().max(60).optional(),
    caption: z.string().min(1).max(300).trim(),
    front: z.enum(['a', 'b']).optional(),
    a: figure.optional(),
    b: figure.optional(),
    arrows: z
      .array(z.tuple([z.number(), z.number(), z.number(), z.number()]))
      .max(6)
      .optional(),
  })
  .strict();
export type DrillStep = z.infer<typeof drillStepSchema>;

export const drillInputSchema = z.object({
  /** The technique's or position's slug: that is how the app finds a technique's drill. */
  slug,
  /** An exercise's drill shows while that exercise runs in a session; it may be solo. */
  kind: z.enum(['position', 'technique', 'exercise']),
  title: z.string().min(2).max(120).trim(),
  status: ContentStatus.default('PUBLISHED'),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  steps: z.array(drillStepSchema).min(1).max(12),
});
export type DrillInput = z.infer<typeof drillInputSchema>;

export interface AdminDrill extends DrillInput {
  id: string;
  updatedAt: string;
}

export const drillPoseInputSchema = z.object({
  name: z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{1,59}$/, 'letters and digits, like mountTop'),
  pose: drillPoseSchema,
});
export type DrillPoseInput = z.infer<typeof drillPoseInputSchema>;

/** What GET /v1/drills serves the app: the same shape as apps/kmp/drills/drills.json. */
export interface DrillLibraryResponse {
  poses: Record<string, DrillPose>;
  drills: Array<{
    id: string;
    kind: 'position' | 'technique' | 'exercise';
    title: string;
    steps: DrillStep[];
  }>;
}

// ───────────────────────────── Translations ──────────────────────────

/** One English text the app shows, where it comes from, and its translations. */
export interface AdminTranslationRow {
  source: string;
  /** "Technique · Armbar from Closed Guard · summary", for finding it again. */
  where: string[];
  translations: Record<ContentLocale, string | null>;
}

export const translationQuerySchema = z.object({
  q: z.string().max(100).trim().optional(),
  missing: ContentLocale.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type TranslationQuery = z.infer<typeof translationQuerySchema>;

export const translationInputSchema = z.object({
  locale: ContentLocale,
  source: z.string().min(1).max(2000),
  /** Empty removes the translation, so the app shows the English. */
  text: z.string().max(2000).trim(),
});
export type TranslationInput = z.infer<typeof translationInputSchema>;

// ───────────────────────────── Users ─────────────────────────────────

export const adminUserQuerySchema = z.object({
  q: z.string().max(100).trim().optional(),
  role: PlatformRole.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;

export interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  role: PlatformRole;
  belt: Belt;
  tier: AccessTier;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminEntitlement {
  id: string;
  tier: AccessTier;
  source: string;
  programId: string | null;
  startsAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
}

export interface AdminUserDetail extends AdminUserRow {
  stripes: number;
  entitlements: AdminEntitlement[];
  academies: Array<{ id: string; name: string; role: string }>;
  sessionsLogged: number;
  lastSessionAt: string | null;
}

export const setRoleSchema = z.object({ role: PlatformRole });
export type SetRoleInput = z.infer<typeof setRoleSchema>;

/** Suspending signs the user out everywhere and refuses new sign-ins until reactivated. */
export const setActiveSchema = z.object({ isActive: z.boolean() });
export type SetActiveInput = z.infer<typeof setActiveSchema>;

export const grantInputSchema = z.object({
  tier: AccessTier.exclude(['FREE']),
  /** Null: no end date. */
  expiresAt: z.iso
    .datetime()
    .nullish()
    .transform((v) => v ?? null),
});
export type GrantInput = z.infer<typeof grantInputSchema>;

// ───────────────────────────── Academies and audit ────────────────────

export interface AdminAcademyRow {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  timezone: string | null;
  members: number;
  coaches: number;
  classesHeld: number;
  createdAt: string;
}

export const auditQuerySchema = z.object({
  action: z.string().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;

export interface AdminAuditEntry {
  id: string;
  action: string;
  subject: string | null;
  actor: { id: string; email: string } | null;
  metadata: unknown;
  createdAt: string;
}
