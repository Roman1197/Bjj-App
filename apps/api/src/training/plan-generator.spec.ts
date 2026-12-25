import type { Belt, TechniqueType } from '@bjj/shared';
import {
  generatePlan,
  MAX_LOCKED_PER_SESSION,
  pickTechniques,
  rng,
  type DrillCandidate,
  type GeneratorContext,
  type PlanSpec,
  type TechniqueCandidate,
} from './plan-generator';

const positions = [
  { slug: 'closed-guard', name: 'Closed Guard', family: 'guard' },
  { slug: 'half-guard', name: 'Half Guard', family: 'guard' },
  { slug: 'mount', name: 'Mount', family: 'top' },
  { slug: 'standing', name: 'Standing', family: 'standing' },
];

function drill(overrides: Partial<DrillCandidate> & Pick<DrillCandidate, 'slug'>): DrillCandidate {
  return {
    id: overrides.slug,
    name: overrides.slug,
    category: 'WARMUP',
    mode: 'SOLO',
    ruleset: 'BOTH',
    minBelt: 'WHITE',
    workSeconds: 40,
    restSeconds: 20,
    rounds: 2,
    perSide: false,
    animationSlug: null,
    positions: [],
    families: [],
    techniques: [],
    accessTier: 'FREE',
    isPlayable: true,
    ...overrides,
  };
}

let n = 0;
function technique(
  overrides: Partial<TechniqueCandidate> & { positionSlug: string; type: TechniqueType },
): TechniqueCandidate {
  n += 1;
  const family = positions.find((p) => p.slug === overrides.positionSlug)?.family ?? null;
  return {
    id: `t${n}`,
    slug: `technique-${n}`,
    name: `Technique ${n}`,
    ruleset: 'BOTH',
    belt: 'WHITE',
    family,
    accessTier: 'FREE',
    isPlayable: true,
    favorite: false,
    recent: false,
    ...overrides,
  };
}

function library(belt: Belt = 'WHITE'): GeneratorContext {
  const types: TechniqueType[] = ['SWEEP', 'SUBMISSION', 'ESCAPE', 'GUARD', 'PASS'];
  const techniques: TechniqueCandidate[] = [];
  for (const p of positions) {
    for (const type of types) {
      techniques.push(technique({ positionSlug: p.slug, type }));
      techniques.push(technique({ positionSlug: p.slug, type, belt: 'BLUE' }));
      techniques.push(technique({ positionSlug: p.slug, type, belt: 'BROWN' }));
    }
  }
  return {
    belt,
    positions,
    techniques,
    drills: [
      drill({ slug: 'shrimps', families: ['guard'] }),
      drill({ slug: 'bridges', families: ['top'] }),
      drill({ slug: 'jog' }),
      drill({ slug: 'sprawls', families: ['standing'] }),
      drill({ slug: 'partner-pummel', mode: 'PARTNER', category: 'PARTNER_DRILL' }),
      drill({
        slug: 'flow',
        category: 'SOLO_MOVEMENT',
        workSeconds: 60,
        restSeconds: 15,
        rounds: 3,
      }),
      drill({ slug: 'granby', category: 'SOLO_MOVEMENT', families: ['guard'], rounds: 3 }),
      drill({ slug: 'hips', category: 'MOBILITY', workSeconds: 45, restSeconds: 0, rounds: 2 }),
      drill({
        slug: 'guard-rounds',
        category: 'SITUATIONAL',
        mode: 'PARTNER',
        positions: ['closed-guard'],
        workSeconds: 120,
        restSeconds: 30,
      }),
    ],
  };
}

const spec = (overrides: Partial<PlanSpec> = {}): PlanSpec => ({
  kind: 'SESSION',
  goal: 'POSITION',
  positionSlug: 'closed-guard',
  minutes: 60,
  mode: 'PARTNER',
  ruleset: 'BOTH',
  seed: 42,
  ...overrides,
});

const seconds = (blocks: Array<{ seconds: number }>) => blocks.reduce((s, b) => s + b.seconds, 0);

describe('generatePlan: a single session', () => {
  it('fills the session length, give or take a minute', () => {
    for (const minutes of [15, 30, 45, 60, 90]) {
      const session = generatePlan(library(), spec({ minutes })).sessions[0]!;
      expect(Math.abs(seconds(session.blocks) - minutes * 60)).toBeLessThanOrEqual(90);
    }
  });

  it('runs warm-up, then technique, then situational sparring, then cooldown', () => {
    const order = ['WARMUP', 'TECHNIQUE', 'SITUATIONAL', 'COOLDOWN'];
    const phases = generatePlan(library(), spec()).sessions[0]!.blocks.map((b) => b.phase);
    const indexes = phases.map((p) => order.indexOf(p));
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    expect(new Set(phases)).toEqual(new Set(order));
  });

  it('warms up for the position family first', () => {
    const warmup = generatePlan(library(), spec()).sessions[0]!.blocks.filter(
      (b) => b.phase === 'WARMUP',
    );
    expect(warmup[0]!.slug).toBe('shrimps');
  });

  it('uses a situational drill linked to the focus position', () => {
    const situational = generatePlan(library(), spec()).sessions[0]!.blocks.find(
      (b) => b.phase === 'SITUATIONAL',
    );
    expect(situational?.slug).toBe('guard-rounds');
  });

  it('falls back to generic positional sparring when nothing is linked', () => {
    const situational = generatePlan(
      library(),
      spec({ positionSlug: 'mount' }),
    ).sessions[0]!.blocks.find((b) => b.phase === 'SITUATIONAL');
    expect(situational?.kind).toBe('custom');
    expect(situational?.note).toBe('Mount');
  });

  it('draws techniques from the focus position', () => {
    const ctx = library();
    const picks = generatePlan(ctx, spec()).sessions[0]!.blocks.filter(
      (b) => b.kind === 'technique',
    );
    expect(picks.length).toBeGreaterThan(0);
    for (const b of picks) {
      expect(ctx.techniques.find((t) => t.slug === b.slug)?.positionSlug).toBe('closed-guard');
    }
  });

  it('keeps to the athlete belt, with at most one technique from the next belt', () => {
    const ctx = library('WHITE');
    const picks = generatePlan(ctx, spec({ minutes: 90 }))
      .sessions[0]!.blocks.filter((b) => b.kind === 'technique')
      .map((b) => ctx.techniques.find((t) => t.slug === b.slug)!);
    expect(picks.every((t) => t.belt !== 'BROWN')).toBe(true);
    expect(picks.filter((t) => t.belt === 'BLUE').length).toBeLessThanOrEqual(1);
  });

  it('is the same plan for the same seed, and a different one for another', () => {
    const ctx = library();
    const a = generatePlan(ctx, spec({ seed: 7 }));
    const b = generatePlan(ctx, spec({ seed: 7 }));
    expect(a).toEqual(b);
    const slugs = (seed: number) =>
      generatePlan(ctx, spec({ seed, goal: 'GENERAL', positionSlug: undefined }))
        .sessions[0]!.blocks.map((x) => x.slug)
        .join();
    const variants = new Set([1, 2, 3, 4, 5].map(slugs));
    expect(variants.size).toBeGreaterThan(1);
  });

  it('solo sessions have no partner work and only shadowable techniques', () => {
    const session = generatePlan(library(), spec({ mode: 'SOLO' })).sessions[0]!;
    expect(session.blocks.some((b) => b.phase === 'SITUATIONAL')).toBe(false);
    expect(session.blocks.some((b) => b.slug === 'partner-pummel')).toBe(false);
    for (const b of session.blocks.filter((x) => x.kind === 'technique')) {
      expect(['ESCAPE', 'GUARD', 'TRANSITION', 'DRILL']).toContain(b.techniqueType);
    }
  });

  it('respects the goal: escapes only escapes, takedown defense only standing', () => {
    const ctx = library();
    const escapes = generatePlan(ctx, spec({ goal: 'ESCAPES', positionSlug: undefined }));
    for (const b of escapes.sessions[0]!.blocks.filter((x) => x.kind === 'technique')) {
      expect(b.techniqueType).toBe('ESCAPE');
    }
    const takedowns = generatePlan(
      ctx,
      spec({ goal: 'TAKEDOWN_DEFENSE', positionSlug: undefined }),
    );
    for (const b of takedowns.sessions[0]!.blocks.filter((x) => x.kind === 'technique')) {
      expect(ctx.techniques.find((t) => t.slug === b.slug)?.family).toBe('standing');
    }
  });

  it('filters by ruleset', () => {
    const ctx = library();
    ctx.techniques = ctx.techniques.map((t, i) => ({ ...t, ruleset: i % 2 ? 'GI' : 'NOGI' }));
    const plan = generatePlan(ctx, spec({ ruleset: 'NOGI' }));
    for (const b of plan.sessions[0]!.blocks.filter((x) => x.kind === 'technique')) {
      expect(ctx.techniques.find((t) => t.slug === b.slug)?.ruleset).toBe('NOGI');
    }
  });
});

describe('exercises written for a technique', () => {
  // A library where only one closed-guard technique exists, so we know what gets picked.
  function focused() {
    const ctx = library();
    const target = ctx.techniques.find(
      (t) => t.positionSlug === 'closed-guard' && t.type === 'SUBMISSION' && t.belt === 'WHITE',
    )!;
    ctx.techniques = [target];
    ctx.drills.push(
      drill({ slug: 'for-the-target', techniques: [target.slug], workSeconds: 30, rounds: 2 }),
      drill({
        slug: 'partner-drill-for-target',
        category: 'PARTNER_DRILL',
        mode: 'PARTNER',
        techniques: [target.slug],
        workSeconds: 60,
        restSeconds: 20,
        rounds: 2,
      }),
    );
    return { ctx, target };
  }

  it('warm up for the techniques the session picked, before anything else', () => {
    const { ctx } = focused();
    const warmup = generatePlan(ctx, spec()).sessions[0]!.blocks.filter(
      (b) => b.phase === 'WARMUP',
    );
    expect(warmup[0]!.slug).toBe('for-the-target');
  });

  it('add the partner drill written for a picked technique to the technique phase', () => {
    const { ctx, target } = focused();
    const technique = generatePlan(ctx, spec()).sessions[0]!.blocks.filter(
      (b) => b.phase === 'TECHNIQUE',
    );
    expect(technique.map((b) => b.slug)).toEqual([target.slug, 'partner-drill-for-target']);
  });

  it('still fill the session length', () => {
    const { ctx } = focused();
    for (const minutes of [30, 60]) {
      const blocks = generatePlan(ctx, spec({ minutes })).sessions[0]!.blocks;
      expect(Math.abs(seconds(blocks) - minutes * 60)).toBeLessThanOrEqual(90);
    }
  });
});

describe('locked content', () => {
  it('shows at most one technique the athlete cannot open, and counts it', () => {
    const ctx = library();
    ctx.techniques = ctx.techniques.map((t) => ({ ...t, accessTier: 'PRO', isPlayable: false }));
    const plan = generatePlan(ctx, spec({ minutes: 90 }));
    const locked = plan.sessions[0]!.blocks.filter((b) => !b.isPlayable);
    expect(locked.length).toBe(MAX_LOCKED_PER_SESSION);
    expect(plan.lockedBlocks).toBe(MAX_LOCKED_PER_SESSION);
  });

  it('never puts a locked exercise in the warm-up', () => {
    const ctx = library();
    ctx.drills = ctx.drills.map((d) => ({ ...d, isPlayable: d.slug !== 'shrimps' }));
    const warmup = generatePlan(ctx, spec()).sessions[0]!.blocks.filter(
      (b) => b.phase === 'WARMUP',
    );
    expect(warmup.some((b) => b.slug === 'shrimps')).toBe(false);
  });
});

describe('pickTechniques', () => {
  it('prefers favorites and avoids what was trained recently', () => {
    const ctx = library();
    const guard = ctx.techniques.filter(
      (t) => t.positionSlug === 'closed-guard' && t.belt === 'WHITE',
    );
    const favorite = guard[0]!;
    const recent = guard[1]!;
    ctx.techniques = ctx.techniques.map((t) =>
      t.id === favorite.id
        ? { ...t, favorite: true }
        : t.id === recent.id
          ? { ...t, recent: true }
          : t,
    );
    const picks = pickTechniques(ctx, spec(), 3, new Set(), rng(1));
    expect(picks.map((t) => t.id)).toContain(favorite.id);
    expect(picks.map((t) => t.id)).not.toContain(recent.id);
  });

  it('spreads picks across technique types', () => {
    const picks = pickTechniques(library(), spec(), 4, new Set(), rng(3));
    expect(new Set(picks.map((t) => t.type)).size).toBe(4);
  });
});

describe('generatePlan: a cycle', () => {
  const cycle = (overrides: Partial<PlanSpec> = {}) =>
    generatePlan(
      library('BLUE'),
      spec({ kind: 'CYCLE', weeks: 4, sessionsPerWeek: 3, ...overrides }),
    );

  it('has weeks × sessions, numbered', () => {
    const plan = cycle();
    expect(plan.sessions).toHaveLength(12);
    expect(plan.sessions[4]).toMatchObject({ week: 2, day: 2 });
  });

  it('rotates techniques before repeating them', () => {
    const plan = cycle({ weeks: 2, sessionsPerWeek: 2, minutes: 30 });
    const slugs = plan.sessions.flatMap((s) =>
      s.blocks.filter((b) => b.kind === 'technique').map((b) => b.slug),
    );
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('competition prep tapers in the last week and gets more live work', () => {
    const plan = cycle({ goal: 'COMPETITION_PREP', positionSlug: undefined, minutes: 60 });
    const first = plan.sessions[0]!;
    const last = plan.sessions[plan.sessions.length - 1]!;
    expect(last.minutes).toBeLessThan(first.minutes);
    const liveShare = (s: typeof first) =>
      seconds(s.blocks.filter((b) => b.phase === 'SITUATIONAL')) / seconds(s.blocks);
    const week3 = plan.sessions.find((s) => s.week === 3)!;
    expect(liveShare(week3)).toBeGreaterThan(liveShare(first));
  });
});
