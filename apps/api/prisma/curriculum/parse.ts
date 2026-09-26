/**
 * Reads docs/curriculum into records the importer can write.
 *
 * The markdown is the source of truth (see docs/curriculum/README.md), so this is strict:
 * anything it cannot read exactly is an error naming the file and the record, never a
 * technique silently left out of the import.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Level, Ruleset, TechniqueType } from '@prisma/client';

export const BELTS = ['white', 'blue', 'purple', 'brown', 'black'] as const;
export type CurriculumBelt = (typeof BELTS)[number];

/** Five belts, three levels. See "Belts and levels" in the curriculum README. */
export const LEVEL_BY_BELT: Record<CurriculumBelt, Level> = {
  white: Level.FUNDAMENTAL,
  blue: Level.INTERMEDIATE,
  purple: Level.INTERMEDIATE,
  brown: Level.ADVANCED,
  black: Level.ADVANCED,
};

export interface CurriculumRecord {
  file: string;
  belt: CurriculumBelt;
  batch: number;
  number: number;
  name: string;
  slug: string;
  type: TechniqueType;
  level: Level;
  ruleset: Ruleset;
  /** null for records that apply across positions; `positionId` is optional. */
  positionSlug: string | null;
  /** The real position, which is often more specific than the slug it maps to. */
  positionText: string;
  steps: string[];
  goldenRule: string;
}

const FILE = /^(white|blue|purple|brown|black)-belt-(\d{2})-[a-z-]+\.md$/;
const HEADING = /^### (\d+)\. (.+)$/;
const POSITION = /^- \*\*Position:\*\* (.+?) — (?:`([a-z0-9-]+)`|no position)/;
const SLUG = /\*\*Slug:\*\* `([a-z0-9-]+)`/;
const TYPE = /\*\*Type:\*\* `([A-Z_]+)`/;
const RULESET = /\*\*Ruleset:\*\* `([A-Z]+)`/;
const STEP = /^ {2}\d+\. (.+)$/;
const GOLDEN_RULE = /^- \*\*Golden rule:\*\* (.+)$/;
/** Hand-written white belt batches state the type once for all 20 records. */
const BATCH_TYPE = /All 20 are `type: ([A-Z_]+)`/;
const TABLE_ROW_SLUG = /^\| *\d+ *\|.*\| *`([a-z0-9-]+)` *\|$/;
const SLUG_FORMAT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const TYPES = new Set<string>(Object.values(TechniqueType));
const RULESETS = new Set<string>(Object.values(Ruleset));

export class CurriculumError extends Error {
  constructor(readonly problems: string[]) {
    super(`The curriculum has ${problems.length} problem(s):\n  - ${problems.join('\n  - ')}`);
  }
}

export function parseBatch(file: string, markdown: string): CurriculumRecord[] {
  const match = FILE.exec(file);
  if (!match)
    throw new CurriculumError([`${file}: not a batch file name (<belt>-belt-NN-<name>.md)`]);
  const belt = match[1] as CurriculumBelt;
  const batch = Number(match[2]);
  const batchType = BATCH_TYPE.exec(markdown)?.[1];

  const problems: string[] = [];
  const records: CurriculumRecord[] = [];
  const lines = markdown.split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const heading = HEADING.exec(lines[i]!);
    if (!heading) continue;

    const block: string[] = [];
    for (let j = i + 1; j < lines.length && !/^(#{2,3} |---)/.test(lines[j]!); j += 1)
      block.push(lines[j]!);

    const number = Number(heading[1]);
    const name = heading[2]!.trim();
    const where = `${file} #${number} (${name})`;
    const find = (re: RegExp) => block.map((l) => re.exec(l)).find(Boolean) ?? null;

    const position = find(POSITION);
    const slug = find(SLUG)?.[1];
    const type = find(TYPE)?.[1] ?? batchType;
    const ruleset = find(RULESET)?.[1] ?? Ruleset.BOTH;
    const rule = find(GOLDEN_RULE)?.[1]?.trim();

    const stepsAt = block.findIndex((l) => l.trim() === '- **Steps:**');
    const steps: string[] = [];
    if (stepsAt >= 0) {
      for (const line of block.slice(stepsAt + 1)) {
        const step = STEP.exec(line);
        if (!step) break;
        steps.push(step[1]!.trim());
      }
    }

    const before = problems.length;
    if (number !== records.length + 1)
      problems.push(`${where}: expected record #${records.length + 1}`);
    if (!position) problems.push(`${where}: no "Position:" line`);
    if (!slug) problems.push(`${where}: no "Slug:"`);
    else if (!SLUG_FORMAT.test(slug)) problems.push(`${where}: slug "${slug}" is not kebab-case`);
    if (!type) problems.push(`${where}: no "Type:", and the batch does not state one`);
    else if (!TYPES.has(type)) problems.push(`${where}: type ${type} is not in TechniqueType`);
    if (!RULESETS.has(ruleset)) problems.push(`${where}: ruleset ${ruleset} is not in Ruleset`);
    if (steps.length < 2 || steps.length > 6)
      problems.push(`${where}: ${steps.length} steps; expected 2 to 6`);
    if (!rule) problems.push(`${where}: no "Golden rule:"`);

    // Always advance the count, so one bad record does not report every later one as misnumbered.
    if (problems.length > before) {
      records.push(null as unknown as CurriculumRecord);
      continue;
    }
    records.push({
      file,
      belt,
      batch,
      number,
      name,
      slug: slug!,
      type: type as TechniqueType,
      level: LEVEL_BY_BELT[belt],
      ruleset: ruleset as Ruleset,
      positionSlug: position![2] ?? null,
      positionText: position![1]!.trim(),
      steps,
      goldenRule: rule!,
    });
  }

  if (records.length === 0) problems.push(`${file}: no records found`);

  // The summary table and the records are written separately; catch them drifting apart.
  const tableSlugs = lines.map((l) => TABLE_ROW_SLUG.exec(l)?.[1]).filter((s): s is string => !!s);
  const recordSlugs = records.filter(Boolean).map((r) => r.slug);
  if (problems.length === 0 && tableSlugs.join() !== recordSlugs.join()) {
    problems.push(`${file}: the summary table does not match the records`);
  }

  if (problems.length > 0) throw new CurriculumError(problems);
  return records;
}

/** Every batch in `dir`, in belt order then batch order, with slugs unique across all of them. */
export function readCurriculum(dir: string): CurriculumRecord[] {
  const files = readdirSync(dir)
    .filter((f) => FILE.test(f))
    .sort((a, b) => {
      const belt = (f: string) => BELTS.indexOf(f.split('-')[0] as CurriculumBelt);
      return belt(a) - belt(b) || a.localeCompare(b);
    });
  if (files.length === 0) throw new CurriculumError([`${dir}: no batch files found`]);

  const problems: string[] = [];
  const records: CurriculumRecord[] = [];
  for (const file of files) {
    try {
      records.push(...parseBatch(file, readFileSync(join(dir, file), 'utf8')));
    } catch (error) {
      if (!(error instanceof CurriculumError)) throw error;
      problems.push(...error.problems);
    }
  }

  const seen = new Map<string, string>();
  for (const r of records) {
    const first = seen.get(r.slug);
    if (first) problems.push(`slug "${r.slug}" is used in ${first} and ${r.file} #${r.number}`);
    else seen.set(r.slug, `${r.file} #${r.number}`);
  }

  if (problems.length > 0) throw new CurriculumError(problems);
  return records;
}

/** The `body` column: the real position, then the steps as a numbered markdown list. */
export function renderBody(record: CurriculumRecord): string {
  const steps = record.steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
  return `**Position:** ${record.positionText}\n\n${steps}`;
}
