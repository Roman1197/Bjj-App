import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CurriculumError, parseBatch, readCurriculum, renderBody } from './parse';

const DOCS = join(__dirname, '../../../../docs/curriculum');

describe('readCurriculum on the real batches', () => {
  const records = readCurriculum(DOCS);
  const bySlug = new Map(records.map((r) => [r.slug, r]));

  it('reads every batch: 600 records, 120 per belt, unique slugs', () => {
    expect(records).toHaveLength(600);
    expect(new Set(records.map((r) => r.slug)).size).toBe(600);
    for (const belt of ['white', 'blue', 'purple', 'brown', 'black']) {
      expect(records.filter((r) => r.belt === belt)).toHaveLength(120);
    }
  });

  it('reads per-record types in the batch 06 files, which mix submissions with other moves', () => {
    expect(bySlug.get('japanese-necktie')?.type).toBe('SUBMISSION');
    expect(bySlug.get('lumberjack-sweep')).toMatchObject({ type: 'SWEEP', ruleset: 'GI' });
    expect(bySlug.get('saddle-inside-heel-hook')).toMatchObject({
      type: 'SUBMISSION',
      ruleset: 'NOGI',
      level: 'ADVANCED',
    });
  });

  it('applies the batch-level type in the hand-written white belt batches', () => {
    const batch = records.filter((r) => r.file === 'white-belt-01-escapes-defenses.md');
    expect(batch).toHaveLength(20);
    expect(new Set(batch.map((r) => r.type))).toEqual(new Set(['ESCAPE']));
  });

  it('reads per-record rulesets and defaults the rest to BOTH', () => {
    expect(bySlug.get('cross-collar-choke-from-guard')?.ruleset).toBe('GI');
    expect(bySlug.get('heel-hook-from-ashi-garami')?.ruleset).toBe('NOGI');
    expect(bySlug.get('upa-trap-and-roll')?.ruleset).toBe('BOTH');
  });

  it('keeps text after the position slug out of the slug', () => {
    const scarf = bySlug.get('scarf-hold-escape');
    expect(scarf?.positionSlug).toBe('side-control');
    expect(scarf?.positionText).toBe('Kesa gatame, bottom');
  });

  it('leaves the position empty for records that apply across positions', () => {
    expect(bySlug.get('defensive-priorities')?.positionSlug).toBeNull();
  });

  it('maps belts onto the three levels', () => {
    expect(bySlug.get('upa-trap-and-roll')?.level).toBe('FUNDAMENTAL');
    expect(bySlug.get('berimbolo')?.level).toBe('INTERMEDIATE');
    expect(bySlug.get('inside-heel-hook')?.level).toBe('ADVANCED');
  });

  it('renders the body as the real position followed by numbered steps', () => {
    const body = renderBody(bySlug.get('upa-trap-and-roll')!);
    expect(body.split('\n')[0]).toBe('**Position:** Mount, bottom');
    expect(body).toMatch(/\n\n1\. Trap their wrist/);
    expect(body).toMatch(/\n3\. Follow them over/);
  });
});

function batch(records: string[], table?: string[]): string {
  const slugs = table ?? records.map((_, i) => `move-${i + 1}`);
  return [
    '# Test batch',
    '',
    '| # | Technique | Type | Position | Slug |',
    '|---|---|---|---|---|',
    ...slugs.map((s, i) => `| ${i + 1} | Move | SWEEP | mount | \`${s}\` |`),
    '',
    '---',
    '',
    ...records,
  ].join('\n');
}

function record(n: number, overrides: { type?: string; rule?: string | null } = {}): string {
  return [
    `### ${n}. Move ${n}`,
    '',
    '- **Position:** Mount, bottom — `mount`',
    `- **Type:** \`${overrides.type ?? 'SWEEP'}\` · **Slug:** \`move-${n}\``,
    '- **Steps:**',
    '  1. First.',
    '  2. Second.',
    overrides.rule === null ? '' : `- **Golden rule:** ${overrides.rule ?? 'The rule.'}`,
    '',
  ].join('\n');
}

describe('parseBatch', () => {
  const file = 'blue-belt-09-test.md';

  it('parses a well-formed batch', () => {
    const records = parseBatch(file, batch([record(1), record(2)]));
    expect(records.map((r) => r.slug)).toEqual(['move-1', 'move-2']);
    expect(records[0]).toMatchObject({
      belt: 'blue',
      batch: 9,
      type: 'SWEEP',
      steps: ['First.', 'Second.'],
    });
  });

  it('names the file and record when a field is missing', () => {
    expect(() => parseBatch(file, batch([record(1), record(2, { rule: null })]))).toThrow(
      /blue-belt-09-test\.md #2 \(Move 2\): no "Golden rule:"/,
    );
  });

  it('rejects a type the schema does not have', () => {
    expect(() => parseBatch(file, batch([record(1, { type: 'DEFENSE' })]))).toThrow(
      /type DEFENSE is not in TechniqueType/,
    );
  });

  it('rejects a summary table that has drifted from the records', () => {
    expect(() => parseBatch(file, batch([record(1)], ['something-else']))).toThrow(
      /summary table does not match/,
    );
  });

  it('rejects a file that is not named like a batch', () => {
    expect(() => parseBatch('notes.md', batch([record(1)]))).toThrow(CurriculumError);
  });
});

describe('readCurriculum', () => {
  it('rejects a slug used in two batches', () => {
    const dir = mkdtempSync(join(tmpdir(), 'curriculum-'));
    writeFileSync(join(dir, 'white-belt-01-a.md'), batch([record(1)]));
    writeFileSync(join(dir, 'white-belt-02-b.md'), batch([record(1)]));
    expect(() => readCurriculum(dir)).toThrow(
      /slug "move-1" is used in white-belt-01-a\.md #1 and white-belt-02-b\.md #1/,
    );
  });
});
