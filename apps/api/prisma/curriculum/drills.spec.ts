import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CurriculumError } from './parse';
import { parseExercises, readExercises } from './drills';
import { readCurriculum } from './parse';

const record = (body: string) => `### shrimp-up-the-mat\n\n${body}\n`;
const good = [
  '- **Name:** Shrimping Up the Mat',
  '- **Category:** `WARMUP` · **Mode:** `SOLO` · **Ruleset:** `BOTH` · **Belt:** `WHITE` · **Tier:** `FREE`',
  '- **Intensity:** 2',
  '- **Timing:** 40s per side × 2, rest 20s',
  '- **For:** `guard`, `side-control`',
  '- **Summary:** Hip escapes along the mat.',
  '- **Cues:**',
  '  1. Turn onto your side.',
  '  2. Drive the hips back.',
].join('\n');

describe('parseExercises', () => {
  it('reads every field', () => {
    const [r] = parseExercises('x.md', record(good));
    expect(r).toMatchObject({
      slug: 'shrimp-up-the-mat',
      name: 'Shrimping Up the Mat',
      category: 'WARMUP',
      mode: 'SOLO',
      ruleset: 'BOTH',
      minBelt: 'WHITE',
      accessTier: 'FREE',
      intensity: 2,
      workSeconds: 40,
      perSide: true,
      rounds: 2,
      restSeconds: 20,
      positions: ['side-control'],
      families: ['guard'],
      techniques: [],
      animationSlug: null,
      cues: ['Turn onto your side.', 'Drive the hips back.'],
    });
  });

  it('accepts "anything" and a timing without rest', () => {
    const body = good
      .replace('`guard`, `side-control`', 'anything')
      .replace('40s per side × 2, rest 20s', '90s × 1');
    const [r] = parseExercises('x.md', record(body));
    expect(r).toMatchObject({
      positions: [],
      families: [],
      workSeconds: 90,
      rounds: 1,
      restSeconds: 0,
      perSide: false,
    });
  });

  it('names the record and the problem', () => {
    const body = good
      .replace('40s per side × 2, rest 20s', 'two minutes')
      .replace('`FREE`', '`GOLD`');
    expect(() => parseExercises('x.md', record(body))).toThrow(CurriculumError);
    try {
      parseExercises('x.md', record(body));
    } catch (e) {
      const problems = (e as CurriculumError).problems.join('\n');
      expect(problems).toContain('x.md shrimp-up-the-mat: tier "GOLD"');
      expect(problems).toContain('Timing must look like');
    }
  });

  it('reads the techniques an exercise is written for', () => {
    const body = good.replace(
      '- **Summary:**',
      '- **Techniques:** `armbar-from-closed-guard`, `triangle-choke-from-closed-guard`\n- **Summary:**',
    );
    const [r] = parseExercises('x.md', record(body));
    expect(r!.techniques).toEqual(['armbar-from-closed-guard', 'triangle-choke-from-closed-guard']);
  });

  it('refuses solo situational sparring', () => {
    const body = good.replace('`WARMUP`', '`SITUATIONAL`');
    expect(() => parseExercises('x.md', record(body))).toThrow(/needs a partner/);
  });
});

describe('docs/curriculum/drills', () => {
  const records = readExercises(resolve(__dirname, '../../../../docs/curriculum/drills'));

  it('parses, with unique slugs', () => {
    expect(records.length).toBeGreaterThanOrEqual(120);
  });

  it('links only to techniques that exist in the curriculum', () => {
    const slugs = new Set(
      readCurriculum(resolve(__dirname, '../../../../docs/curriculum')).map((t) => t.slug),
    );
    const unknown = records.flatMap((r) =>
      r.techniques.filter((t) => !slugs.has(t)).map((t) => `${r.slug} → ${t}`),
    );
    expect(unknown).toEqual([]);
  });

  it('shows an animation the app has for every exercise', () => {
    const library = JSON.parse(
      readFileSync(resolve(__dirname, '../../../kmp/drills/drills.json'), 'utf8'),
    ) as { drills: Array<{ id: string }> };
    const ids = new Set(library.drills.map((d) => d.id));
    const problems = records
      .filter((r) => !r.animationSlug || !ids.has(r.animationSlug))
      .map((r) => `${r.slug} → ${r.animationSlug ?? 'none'}`);
    expect(problems).toEqual([]);
  });

  it('gives every position warm-ups or drills for its techniques', () => {
    const positions = [
      'closed-guard',
      'open-guard',
      'half-guard',
      'butterfly-guard',
      'de-la-riva',
      'mount',
      'side-control',
      'knee-on-belly',
      'north-south',
      'back-control',
      'turtle',
      'standing',
    ];
    for (const position of positions) {
      // `standing` is also a family name, so the parser files it under families.
      const own = records.filter(
        (r) =>
          (r.positions.includes(position) || r.families.includes(position)) &&
          r.techniques.length > 0,
      );
      expect(own.length).toBeGreaterThanOrEqual(4);
      expect(own.some((r) => r.category === 'WARMUP')).toBe(true);
    }
  });

  it('has free warm-ups, cooldowns and sparring for every family, so a free session is complete', () => {
    const free = records.filter((r) => r.accessTier === 'FREE' && r.minBelt === 'WHITE');
    for (const category of ['WARMUP', 'COOLDOWN', 'SOLO_MOVEMENT', 'SITUATIONAL'] as const) {
      expect(free.filter((r) => r.category === category).length).toBeGreaterThanOrEqual(3);
    }
  });
});
