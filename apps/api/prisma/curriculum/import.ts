/**
 * Writes parsed curriculum records into the Technique table.
 *
 * Ownership decides what an import may change:
 *
 *  - Rows the curriculum created carry the `curriculum` tag. The curriculum owns their
 *    authored fields, so editing a batch file and importing again updates them.
 *  - Any other row with a matching slug (the seed's demonstration techniques, or anything
 *    written through an admin tool) is not the curriculum's to overwrite. The import only
 *    fills fields that are empty, and reports every difference it left alone. This is what
 *    keeps the seed's PRO-tier knee cut and shoulder walk from being demoted to white belt
 *    fundamentals; see "Gaps the curriculum has surfaced" in docs/curriculum/README.md.
 *
 * Status, tier and publish dates are product decisions, so the import never lowers them. New
 * rows start as DRAFT, invisible in the app, and publishing only ever promotes DRAFT rows.
 * `accessTier` is never written: new rows take the schema default and keep whatever is set
 * later.
 */
import {
  ContentStatus,
  type Level,
  type PrismaClient,
  type Ruleset,
  type TechniqueType,
} from '@prisma/client';
import { BELTS, type CurriculumBelt, type CurriculumRecord, renderBody } from './parse';

export const SOURCE_TAG = { slug: 'curriculum', name: 'Curriculum', kind: 'source' } as const;

/** Level loses the belt (five belts, three levels), so the belt is kept as a tag. */
export function beltTag(belt: CurriculumBelt) {
  return {
    slug: `${belt}-belt`,
    name: `${belt[0]!.toUpperCase()}${belt.slice(1)} belt`,
    kind: 'belt',
  };
}
const BELT_TAG_SLUGS = BELTS.map((b) => beltTag(b).slug);

export interface ExistingTechnique {
  id: string;
  slug: string;
  name: string;
  type: TechniqueType;
  level: Level;
  ruleset: Ruleset;
  positionSlug: string | null;
  body: string | null;
  keyDetails: string[];
  status: ContentStatus;
  publishedAt: Date | null;
  tagSlugs: string[];
}

/** The fields the curriculum authors. Everything else on the row belongs to someone else. */
export interface AuthoredFields {
  name: string;
  type: TechniqueType;
  level: Level;
  ruleset: Ruleset;
  positionSlug: string | null;
  body: string;
  keyDetails: string[];
}

export interface Plan {
  slug: string;
  action: 'create' | 'update' | 'fill' | 'unchanged';
  /** Only the fields to write. */
  write: Partial<AuthoredFields>;
  publish: boolean;
  addBeltTag: boolean;
  removeBeltTags: string[];
  /** On rows the curriculum does not own: differences left as the database has them. */
  kept: { field: keyof AuthoredFields; database: string; curriculum: string }[];
}

export function authoredFields(record: CurriculumRecord): AuthoredFields {
  return {
    name: record.name,
    type: record.type,
    level: record.level,
    ruleset: record.ruleset,
    positionSlug: record.positionSlug,
    body: renderBody(record),
    keyDetails: [plainText(record.goldenRule)],
  };
}

/**
 * `body` is markdown, but `keyDetails` is plain text wherever it is shown: the app renders each
 * entry as a bullet. Golden rules use markdown emphasis in the batch files, so strip it here or
 * students see `_and_` instead of `and`.
 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^A-Za-z0-9])_([^_]+)_(?=[^A-Za-z0-9]|$)/g, '$1$2');
}

const show = (v: unknown) => (Array.isArray(v) ? v.join(' | ') : String(v ?? '—'));
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function planRecord(
  record: CurriculumRecord,
  existing: ExistingTechnique | null,
  publishBelt: boolean,
): Plan {
  const wanted = authoredFields(record);
  const belt = beltTag(record.belt).slug;
  const base = {
    slug: record.slug,
    addBeltTag: false,
    removeBeltTags: [] as string[],
    kept: [] as Plan['kept'],
  };

  if (!existing) {
    return { ...base, action: 'create', write: wanted, publish: publishBelt, addBeltTag: true };
  }

  const addBeltTag = !existing.tagSlugs.includes(belt);
  const keys = Object.keys(wanted) as (keyof AuthoredFields)[];

  if (existing.tagSlugs.includes(SOURCE_TAG.slug)) {
    const write: Partial<AuthoredFields> = {};
    for (const key of keys)
      if (!same(existing[key], wanted[key])) Object.assign(write, { [key]: wanted[key] });
    // A record can move between belts when the curriculum is reorganized.
    const removeBeltTags = existing.tagSlugs.filter(
      (t) => BELT_TAG_SLUGS.includes(t) && t !== belt,
    );
    const publish = publishBelt && existing.status === ContentStatus.DRAFT;
    const changed =
      Object.keys(write).length > 0 || addBeltTag || removeBeltTags.length > 0 || publish;
    return {
      ...base,
      action: changed ? 'update' : 'unchanged',
      write,
      publish,
      addBeltTag,
      removeBeltTags,
    };
  }

  // Not ours: fill the gaps, keep everything else, and say what was kept.
  const write: Partial<AuthoredFields> = {};
  if (!existing.body) write.body = wanted.body;
  if (existing.keyDetails.length === 0) write.keyDetails = wanted.keyDetails;
  const kept = keys
    .filter((key) => !(key in write) && !same(existing[key], wanted[key]))
    .map((key) => ({ field: key, database: show(existing[key]), curriculum: show(wanted[key]) }));
  const changed = Object.keys(write).length > 0 || addBeltTag;
  return {
    ...base,
    action: changed ? 'fill' : 'unchanged',
    write,
    publish: false,
    addBeltTag,
    kept,
  };
}

export interface ImportOptions {
  /** Belts whose DRAFT rows should be published. Empty: publish nothing. */
  publish: ReadonlySet<CurriculumBelt>;
  /** Plan and report, then roll everything back. */
  dryRun: boolean;
  now?: Date;
}

export interface ImportReport {
  plans: Plan[];
  /** Rows the curriculum created earlier whose slug no longer appears in any batch. Never deleted. */
  orphaned: string[];
  dryRun: boolean;
}

class RollBack extends Error {
  constructor(readonly report: ImportReport) {
    super('dry run');
  }
}

export async function importCurriculum(
  prisma: PrismaClient,
  records: CurriculumRecord[],
  options: ImportOptions,
): Promise<ImportReport> {
  const now = options.now ?? new Date();
  try {
    return await prisma.$transaction(
      async (tx) => {
        const positions = new Map(
          (await tx.position.findMany({ select: { id: true, slug: true } })).map((p) => [
            p.slug,
            p.id,
          ]),
        );
        const missing = [
          ...new Set(
            records.map((r) => r.positionSlug).filter((s): s is string => !!s && !positions.has(s)),
          ),
        ];
        if (missing.length > 0) {
          throw new Error(
            `Position(s) not in the database: ${missing.join(', ')}. Run the seed first: pnpm --filter @bjj/api seed`,
          );
        }

        const tags = new Map<string, string>();
        for (const tag of [SOURCE_TAG, ...BELTS.map(beltTag)]) {
          const row = await tx.tag.upsert({
            where: { slug: tag.slug },
            create: tag,
            update: {},
            select: { id: true },
          });
          tags.set(tag.slug, row.id);
        }

        const existingRows = await tx.technique.findMany({
          where: { slug: { in: records.map((r) => r.slug) } },
          select: {
            id: true,
            slug: true,
            name: true,
            type: true,
            level: true,
            ruleset: true,
            body: true,
            keyDetails: true,
            status: true,
            publishedAt: true,
            position: { select: { slug: true } },
            tags: { select: { tag: { select: { slug: true } } } },
          },
        });
        const existing = new Map(
          existingRows.map((row): [string, ExistingTechnique] => [
            row.slug,
            {
              ...row,
              positionSlug: row.position?.slug ?? null,
              tagSlugs: row.tags.map((t) => t.tag.slug),
            },
          ]),
        );

        const plans: Plan[] = [];
        for (const record of records) {
          const current = existing.get(record.slug) ?? null;
          const plan = planRecord(record, current, options.publish.has(record.belt));
          plans.push(plan);
          if (plan.action === 'unchanged') continue;

          const { positionSlug, ...fields } = plan.write;
          const data = {
            ...fields,
            ...(positionSlug !== undefined
              ? { positionId: positionSlug ? positions.get(positionSlug)! : null }
              : {}),
          };
          const belt = tags.get(beltTag(record.belt).slug)!;

          if (plan.action === 'create') {
            await tx.technique.create({
              data: {
                slug: record.slug,
                ...(data as Required<typeof data>),
                status: plan.publish ? ContentStatus.PUBLISHED : ContentStatus.DRAFT,
                publishedAt: plan.publish ? now : null,
                tags: { create: [{ tagId: tags.get(SOURCE_TAG.slug)! }, { tagId: belt }] },
              },
            });
            continue;
          }

          const id = current!.id;
          const publish = plan.publish
            ? { status: ContentStatus.PUBLISHED, publishedAt: current!.publishedAt ?? now }
            : {};
          if (Object.keys(data).length > 0 || plan.publish) {
            await tx.technique.update({ where: { id }, data: { ...data, ...publish } });
          }
          if (plan.removeBeltTags.length > 0) {
            await tx.techniqueTag.deleteMany({
              where: { techniqueId: id, tag: { slug: { in: plan.removeBeltTags } } },
            });
          }
          if (plan.addBeltTag)
            await tx.techniqueTag.create({ data: { techniqueId: id, tagId: belt } });
        }

        const orphaned = (
          await tx.technique.findMany({
            where: {
              tags: { some: { tag: { slug: SOURCE_TAG.slug } } },
              slug: { notIn: records.map((r) => r.slug) },
            },
            select: { slug: true },
          })
        ).map((r) => r.slug);

        const report: ImportReport = { plans, orphaned, dryRun: options.dryRun };
        if (options.dryRun) throw new RollBack(report);
        return report;
      },
      // One transaction for the whole curriculum: a failure leaves the database as it was.
      { timeout: 300_000, maxWait: 20_000 },
    );
  } catch (error) {
    if (error instanceof RollBack) return error.report;
    throw error;
  }
}
