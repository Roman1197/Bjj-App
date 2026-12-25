/**
 * Reads docs/curriculum/drills/*.md into TrainingDrill rows, and writes them.
 *
 * Strict like parse.ts: anything it cannot read exactly is an error naming the file and the
 * record, never an exercise silently left out. Format: docs/curriculum/drills/README.md.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  AccessTier,
  Belt,
  DrillCategory,
  DrillMode,
  PrismaClient,
  Ruleset,
} from '@prisma/client';
import { CurriculumError } from './parse';

export const FAMILIES = ['guard', 'top', 'back', 'standing'] as const;

const CATEGORIES = [
  'WARMUP',
  'MOBILITY',
  'SOLO_MOVEMENT',
  'PARTNER_DRILL',
  'SITUATIONAL',
  'COOLDOWN',
];
const MODES = ['SOLO', 'PARTNER'];
const RULESETS = ['GI', 'NOGI', 'BOTH'];
const BELTS = ['WHITE', 'BLUE', 'PURPLE', 'BROWN', 'BLACK'];
const TIERS = ['FREE', 'PRO', 'ELITE'];

export interface ExerciseRecord {
  file: string;
  slug: string;
  name: string;
  category: DrillCategory;
  mode: DrillMode;
  ruleset: Ruleset;
  minBelt: Belt;
  accessTier: AccessTier;
  intensity: number;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  perSide: boolean;
  positions: string[];
  families: string[];
  /** technique slugs this exercise prepares for (docs/curriculum) */
  techniques: string[];
  animationSlug: string | null;
  summary: string;
  cues: string[];
  sortOrder: number;
}

const HEADING = /^### ([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const FIELD = /^- \*\*([A-Za-z]+):\*\* (.+)$/;
const META = /`([A-Z_]+)`/g;
const CUE = /^ {2}\d+\. (.+)$/;
/** "40s × 2, rest 20s", "30s per side × 2", "90s × 1" */
const TIMING = /^(\d+)s( per side)? × (\d+)(?:, rest (\d+)s)?$/;
const SLUG_LIST = /`([a-z0-9-]+)`/g;

export function parseExercises(file: string, markdown: string, startOrder = 0): ExerciseRecord[] {
  const problems: string[] = [];
  const records: ExerciseRecord[] = [];
  const lines = markdown.split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const heading = HEADING.exec(lines[i]!);
    if (!heading) continue;
    const slug = heading[1]!;
    const where = `${file} ${slug}`;

    const fields = new Map<string, string>();
    const cues: string[] = [];
    for (let j = i + 1; j < lines.length && !lines[j]!.startsWith('#'); j += 1) {
      const line = lines[j]!;
      const cue = CUE.exec(line);
      if (cue) {
        cues.push(cue[1]!.trim());
        continue;
      }
      // "Category" carries the whole meta line: Category · Mode · Ruleset · Belt · Tier
      const field = FIELD.exec(line);
      if (field) fields.set(field[1]!.toLowerCase(), field[2]!.trim());
    }

    const need = (key: string) => {
      const value = fields.get(key);
      if (!value) problems.push(`${where}: missing **${key[0]!.toUpperCase()}${key.slice(1)}:**`);
      return value ?? '';
    };

    const meta = [...need('category').matchAll(META)].map((m) => m[1]!);
    const [category, mode, ruleset, belt, tier] = meta;
    if (meta.length !== 5) {
      problems.push(
        `${where}: the Category line needs five values: category, mode, ruleset, belt, tier`,
      );
      continue;
    }
    const check = (value: string | undefined, allowed: string[], what: string) => {
      if (!value || !allowed.includes(value)) {
        problems.push(`${where}: ${what} "${value}" is not one of ${allowed.join(', ')}`);
      }
    };
    check(category, CATEGORIES, 'category');
    check(mode, MODES, 'mode');
    check(ruleset, RULESETS, 'ruleset');
    check(belt, BELTS, 'belt');
    check(tier, TIERS, 'tier');

    const timing = TIMING.exec(need('timing'));
    if (!timing)
      problems.push(`${where}: Timing must look like "40s × 2, rest 20s" or "30s per side × 2"`);

    const intensity = Number(need('intensity'));
    if (![1, 2, 3].includes(intensity)) problems.push(`${where}: Intensity must be 1, 2 or 3`);

    const targets = need('for');
    const slugs = targets === 'anything' ? [] : [...targets.matchAll(SLUG_LIST)].map((m) => m[1]!);
    if (targets !== 'anything' && slugs.length === 0) {
      problems.push(
        `${where}: For must be "anything" or a list of \`position-slug\`s and families`,
      );
    }
    if (category === 'SITUATIONAL' && mode !== 'PARTNER') {
      problems.push(`${where}: situational sparring needs a partner (Mode \`PARTNER\`)`);
    }

    // Optional: the techniques it prepares for, as `technique-slug`s.
    const techniqueField = fields.get('techniques');
    const techniques = techniqueField
      ? [...techniqueField.matchAll(SLUG_LIST)].map((m) => m[1]!)
      : [];
    if (techniqueField && techniques.length === 0) {
      problems.push(`${where}: Techniques must be a list of \`technique-slug\`s`);
    }

    const animation = fields.get('animation');
    const animationSlug = animation ? (/`([a-z0-9-]+)`/.exec(animation)?.[1] ?? null) : null;
    if (animation && !animationSlug) problems.push(`${where}: Animation must be a \`drill-slug\``);

    need('name');
    const summary = need('summary');
    if (cues.length < 2) problems.push(`${where}: needs at least two cues`);

    if (!timing) continue;
    records.push({
      file,
      slug,
      name: fields.get('name') ?? slug,
      category: category as DrillCategory,
      mode: mode as DrillMode,
      ruleset: ruleset as Ruleset,
      minBelt: belt as Belt,
      accessTier: tier as AccessTier,
      intensity,
      workSeconds: Number(timing[1]),
      perSide: Boolean(timing[2]),
      rounds: Number(timing[3]),
      restSeconds: Number(timing[4] ?? 0),
      positions: slugs.filter((s) => !(FAMILIES as readonly string[]).includes(s)),
      families: slugs.filter((s) => (FAMILIES as readonly string[]).includes(s)),
      techniques,
      animationSlug,
      summary,
      cues,
      sortOrder: startOrder + records.length,
    });
  }

  if (problems.length > 0) throw new CurriculumError(problems);
  return records;
}

/** Every .md in the drills directory except the README. Slugs must be unique across files. */
export function readExercises(dir: string): ExerciseRecord[] {
  let files: string[];
  try {
    files = readdirSync(dir)
      .filter((f) => f.endsWith('.md') && f !== 'README.md')
      .sort();
  } catch {
    return [];
  }
  const problems: string[] = [];
  const records: ExerciseRecord[] = [];
  for (const file of files) {
    try {
      records.push(...parseExercises(file, readFileSync(join(dir, file), 'utf8'), records.length));
    } catch (error) {
      if (!(error instanceof CurriculumError)) throw error;
      problems.push(...error.problems);
    }
  }
  const seen = new Set<string>();
  for (const r of records) {
    if (seen.has(r.slug)) problems.push(`exercise slug "${r.slug}" is used twice`);
    seen.add(r.slug);
  }
  if (problems.length > 0) throw new CurriculumError(problems);
  return records;
}

export interface ExerciseImportReport {
  created: number;
  updated: number;
}

/**
 * Upserts every exercise and replaces its links. The markdown owns these rows outright, so
 * edits in the file win; status is only set on create (published unless `draft`), so an
 * exercise someone archived stays archived.
 */
export async function importExercises(
  prisma: PrismaClient,
  records: ExerciseRecord[],
  options: { draft: boolean; dryRun: boolean; now?: Date },
): Promise<ExerciseImportReport> {
  const now = options.now ?? new Date();
  const positions = new Map(
    (await prisma.position.findMany({ select: { id: true, slug: true } })).map((p) => [
      p.slug,
      p.id,
    ]),
  );
  const missing = [
    ...new Set(records.flatMap((r) => r.positions).filter((s) => !positions.has(s))),
  ];
  if (missing.length > 0) {
    throw new Error(`Exercises link to positions not in the database: ${missing.join(', ')}`);
  }
  const techniqueSlugs = [...new Set(records.flatMap((r) => r.techniques))];
  const techniques = new Map(
    (
      await prisma.technique.findMany({
        where: { slug: { in: techniqueSlugs } },
        select: { id: true, slug: true },
      })
    ).map((t) => [t.slug, t.id]),
  );
  const missingTechniques = techniqueSlugs.filter((s) => !techniques.has(s));
  // A dry run against an empty database has no techniques yet; the real run checks.
  if (missingTechniques.length > 0 && !options.dryRun) {
    throw new Error(
      `Exercises link to techniques not in the database (import the curriculum first): ${missingTechniques.join(', ')}`,
    );
  }
  const existing = new Set(
    (
      await prisma.trainingDrill.findMany({
        where: { slug: { in: records.map((r) => r.slug) } },
        select: { slug: true },
      })
    ).map((d) => d.slug),
  );
  const report = {
    created: records.filter((r) => !existing.has(r.slug)).length,
    updated: records.filter((r) => existing.has(r.slug)).length,
  };
  if (options.dryRun) return report;

  await prisma.$transaction(
    async (tx) => {
      for (const r of records) {
        const data = {
          name: r.name,
          category: r.category,
          mode: r.mode,
          ruleset: r.ruleset,
          minBelt: r.minBelt,
          intensity: r.intensity,
          summary: r.summary,
          cues: r.cues,
          workSeconds: r.workSeconds,
          restSeconds: r.restSeconds,
          rounds: r.rounds,
          perSide: r.perSide,
          animationSlug: r.animationSlug,
          accessTier: r.accessTier,
          sortOrder: r.sortOrder,
        };
        const row = await tx.trainingDrill.upsert({
          where: { slug: r.slug },
          create: {
            slug: r.slug,
            ...data,
            status: options.draft ? 'DRAFT' : 'PUBLISHED',
            publishedAt: options.draft ? null : now,
          },
          update: data,
          select: { id: true },
        });
        await tx.drillLink.deleteMany({ where: { drillId: row.id } });
        const links = [
          ...r.positions.map((slug) => ({ drillId: row.id, positionId: positions.get(slug)! })),
          ...r.families.map((family) => ({ drillId: row.id, family })),
        ];
        if (links.length > 0) await tx.drillLink.createMany({ data: links });
      }
    },
    { timeout: 60_000 },
  );
  return report;
}
