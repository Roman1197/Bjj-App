import { drillInputSchema, type DrillPose } from '@bjj/shared';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { publishedAtFor } from './admin-content.service';
import { drillProblems } from './drills.service';
import { isPermutation } from './programs-admin.service';
import { SourceCollector } from './translations.service';
import { listTier } from './users-admin.service';

const full = {
  hip: [100, 100],
  torso: 180,
  head: 184,
  armN: [0, 0],
  armF: [0, 0],
  legN: [0, 0],
  legF: [0, 0],
};

describe('drillProblems', () => {
  const poses: Record<string, DrillPose> = {
    guard: { a: full as never, b: full as never },
  };

  it('accepts a step that only changes a base pose', () => {
    expect(drillProblems([{ from: 'guard', caption: 'Go', a: { torso: 190 } }], poses)).toEqual([]);
  });

  it('accepts a solo step: no partner in the base pose or the step', () => {
    expect(
      drillProblems([{ from: 'alone', caption: 'Go', a: { torso: -80 } }], {
        alone: { a: full as never },
      }),
    ).toEqual([]);
    expect(drillProblems([{ caption: 'Go', a: full as never }], {})).toEqual([]);
  });

  it('names a base pose that does not exist', () => {
    expect(drillProblems([{ from: 'mount', caption: 'Go' }], poses)).toEqual([
      'Step 1: there is no base pose called "mount"',
    ]);
  });

  it('lists what a figure is missing when there is no base', () => {
    const problems = drillProblems(
      [{ caption: 'Go', a: full as never, b: { hip: [1, 1] } as never }],
      poses,
    );
    expect(problems).toEqual(['Step 1: partner (b) has no head, armN, armF, legN, legF, torso']);
  });

  it('counts a neck as a torso, and lets a new torso replace an inherited neck', () => {
    const withNeck = { ...full, torso: undefined, neck: [90, 80] };
    delete (withNeck as { torso?: number }).torso;
    expect(drillProblems([{ caption: 'Go', a: withNeck as never, b: full as never }], {})).toEqual(
      [],
    );
  });

  it('passes every drill the app ships with', () => {
    const library = JSON.parse(
      readFileSync(resolve(__dirname, '../../../kmp/drills/drills.json'), 'utf8'),
    ) as {
      poses: Record<string, DrillPose>;
      drills: Array<{ id: string; kind: string; title: string; steps: unknown[] }>;
    };
    for (const drill of library.drills) {
      const parsed = drillInputSchema.parse({
        slug: drill.id,
        kind: drill.kind,
        title: drill.title,
        steps: drill.steps,
      });
      expect({ id: drill.id, problems: drillProblems(parsed.steps, library.poses) }).toEqual({
        id: drill.id,
        problems: [],
      });
    }
  });
});

describe('isPermutation', () => {
  it('needs every id exactly once', () => {
    expect(isPermutation(['b', 'a'], ['a', 'b'])).toBe(true);
    expect(isPermutation(['a'], ['a', 'b'])).toBe(false);
    expect(isPermutation(['a', 'a'], ['a', 'b'])).toBe(false);
    expect(isPermutation(['a', 'c'], ['a', 'b'])).toBe(false);
  });
});

describe('publishedAtFor', () => {
  const earlier = new Date('2026-01-01T00:00:00Z');

  it('publishes now when published without a date', () => {
    const before = Date.now();
    expect(publishedAtFor('PUBLISHED', null, null)!.getTime()).toBeGreaterThanOrEqual(before);
  });

  it('keeps the first publication date when published again', () => {
    expect(publishedAtFor('PUBLISHED', null, earlier)).toBe(earlier);
  });

  it('uses an explicit date, so a release can be scheduled', () => {
    expect(publishedAtFor('PUBLISHED', '2027-05-01T00:00:00.000Z', null)).toEqual(
      new Date('2027-05-01T00:00:00Z'),
    );
  });

  it('leaves a draft unpublished', () => {
    expect(publishedAtFor('DRAFT', null, null)).toBeNull();
  });
});

describe('listTier', () => {
  it('takes the best grant, and ELITE for staff', () => {
    expect(listTier('USER', [])).toBe('FREE');
    expect(listTier('USER', [{ tier: 'PRO' }, { tier: 'ELITE' }, { tier: 'PRO' }])).toBe('ELITE');
    expect(listTier('ADMIN', [])).toBe('ELITE');
  });
});

describe('SourceCollector', () => {
  it('lists each text once, with every place it appears', () => {
    const c = new SourceCollector();
    c.add('Closed Guard', 'Position · Closed Guard');
    c.add(' Closed Guard ', 'Drill · Closed Guard');
    c.add('', 'Technique · empty');
    c.add(null, 'Technique · null');
    expect(c.list()).toEqual([
      { source: 'Closed Guard', where: ['Position · Closed Guard', 'Drill · Closed Guard'] },
    ]);
  });
});
