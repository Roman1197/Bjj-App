/**
 * Builds a training session, or a multi-week cycle of them, from the exercise and technique
 * libraries. Pure: everything it reads arrives in `GeneratorContext`, so the rules below are
 * tested without a database (plan-generator.spec.ts) and the same seed gives the same plan.
 *
 * A session is three phases, in order:
 *
 *   WARMUP       exercises linked to the focus position or its family, then general ones
 *   TECHNIQUE    techniques from the library at the athlete's belt or below, plus one
 *                "stretch" technique from the next belt; solo sessions use solo movements
 *   SITUATIONAL  positional sparring from the focus (partner sessions only)
 *   COOLDOWN     mobility, in solo sessions and sessions of 45 minutes or more
 *
 * See docs/TRAINING-ENGINE.md for the reasoning behind the numbers.
 */
import {
  drillSeconds,
  type AccessTier,
  type Belt,
  type DrillCategory,
  type DrillMode,
  type PlanBlockView,
  type PlanGoal,
  type PlanKind,
  type PlanPhase,
  type PlanSessionView,
  type PlanView,
  type Ruleset,
  type TechniqueType,
} from '@bjj/shared';

export const BELT_RANK: Record<Belt, number> = {
  WHITE: 0,
  BLUE: 1,
  PURPLE: 2,
  BROWN: 3,
  BLACK: 4,
  CORAL: 5,
  RED: 6,
};

export interface DrillCandidate {
  id: string;
  slug: string;
  name: string;
  category: DrillCategory;
  mode: DrillMode;
  ruleset: Ruleset;
  minBelt: Belt;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  perSide: boolean;
  animationSlug: string | null;
  positions: string[];
  families: string[];
  /** slugs of the techniques it was written for */
  techniques: string[];
  accessTier: AccessTier;
  isPlayable: boolean;
}

export interface TechniqueCandidate {
  id: string;
  slug: string;
  name: string;
  type: TechniqueType;
  ruleset: Ruleset;
  belt: Belt;
  positionSlug: string | null;
  family: string | null;
  accessTier: AccessTier;
  isPlayable: boolean;
  /** the athlete has favorited it */
  favorite: boolean;
  /** the athlete logged it recently */
  recent: boolean;
}

export interface GeneratorContext {
  belt: Belt;
  positions: Array<{ slug: string; name: string; family: string }>;
  drills: DrillCandidate[];
  techniques: TechniqueCandidate[];
}

export interface PlanSpec {
  kind: PlanKind;
  goal: PlanGoal;
  positionSlug?: string | undefined;
  minutes: number;
  mode: DrillMode;
  ruleset: Ruleset;
  seed: number;
  weeks?: number;
  sessionsPerWeek?: number;
}

/** Locked (higher-tier) techniques a session may show. One is a reason to upgrade; more would
 * leave a free user with a session they cannot run. */
export const MAX_LOCKED_PER_SESSION = 1;

/** Minutes of drilling per technique, before the remainder is shared out. */
const MINUTES_PER_TECHNIQUE = 6;
const MAX_TECHNIQUES = 6;

/** Techniques that can honestly be drilled without a partner. */
const SHADOWABLE: TechniqueType[] = ['ESCAPE', 'GUARD', 'TRANSITION', 'DRILL'];

const ATTACK: TechniqueType[] = ['SUBMISSION', 'SWEEP', 'PASS', 'TAKEDOWN', 'CONTROL'];
const DEFENSE: TechniqueType[] = ['ESCAPE', 'GUARD', 'TRANSITION'];

/** Situational sparring: three-minute rounds with a minute to reset. */
const SPARRING_WORK = 180;
const SPARRING_REST = 60;

/** Custom block titles. Fixed English strings, so the app's content translations cover them. */
export const CUSTOM_TITLES = {
  warmup: 'General warm-up',
  sparring: 'Positional sparring',
  cooldown: 'Easy stretching',
  solo: 'Solo movement flow',
} as const;

// ───────────────────────────── Randomness ─────────────────────────────

/** mulberry32: tiny, fast, and the same in every runtime. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// ───────────────────────────── Filters ─────────────────────────────

function rulesetFits(item: Ruleset, session: Ruleset): boolean {
  return session === 'BOTH' || item === 'BOTH' || item === session;
}

function familyOf(ctx: GeneratorContext, positionSlug: string | null | undefined): string | null {
  if (!positionSlug) return null;
  return ctx.positions.find((p) => p.slug === positionSlug)?.family ?? null;
}

/** The families a goal draws on, when it has no single position. */
function goalFamilies(goal: PlanGoal): string[] | null {
  switch (goal) {
    case 'TAKEDOWN_DEFENSE':
      return ['standing'];
    default:
      return null;
  }
}

// ───────────────────────────── Phases ─────────────────────────────

interface Budget {
  warmup: number;
  situational: number;
  cooldown: number;
}

/**
 * How a session's minutes divide. Technique work gets whatever the other phases leave, so the
 * blocks always add up to the session length.
 */
export function budget(minutes: number, mode: DrillMode, goal: PlanGoal, progress = 0): Budget {
  const warmup = clamp(Math.round(minutes * 0.18), 3, 15);
  if (mode === 'SOLO') {
    return { warmup, situational: 0, cooldown: clamp(Math.round(minutes * 0.12), 2, 10) };
  }
  // Competition prep shifts time from drilling to live work as the cycle goes on.
  const share = goal === 'COMPETITION_PREP' ? 0.35 + 0.15 * progress : 0.3;
  return {
    warmup,
    situational: Math.max(4, Math.round(minutes * share)),
    cooldown: minutes >= 45 ? 5 : 0,
  };
}

function drillBlock(phase: PlanPhase, d: DrillCandidate): PlanBlockView {
  return {
    phase,
    kind: 'drill',
    slug: d.slug,
    title: d.name,
    seconds: drillSeconds(d),
    rounds: d.rounds,
    workSeconds: d.workSeconds,
    restSeconds: d.restSeconds,
    perSide: d.perSide,
    reps: null,
    note: null,
    techniqueType: null,
    animationSlug: d.animationSlug,
    accessTier: d.accessTier,
    isPlayable: d.isPlayable,
  };
}

function customBlock(
  phase: PlanPhase,
  title: string,
  seconds: number,
  note: string | null,
  work = seconds,
  rest = 0,
  rounds = 1,
): PlanBlockView {
  return {
    phase,
    kind: 'custom',
    slug: null,
    title,
    seconds,
    rounds,
    workSeconds: work,
    restSeconds: rest,
    perSide: false,
    reps: null,
    note,
    techniqueType: null,
    animationSlug: null,
    accessTier: 'FREE',
    isPlayable: true,
  };
}

/**
 * Exercises of the given categories that suit this session, most relevant first: linked to the
 * focus position, then to its family, then general. Within a rank the order is random.
 */
function rankDrills(
  ctx: GeneratorContext,
  categories: DrillCategory[],
  spec: PlanSpec,
  random: () => number,
  /** drop exercises linked only to other positions (sparring from the wrong spot is useless) */
  strict = false,
  /** the session's techniques: an exercise written for one of them comes first of all */
  picked: ReadonlySet<string> = new Set(),
): DrillCandidate[] {
  const family = familyOf(ctx, spec.positionSlug);
  const families = goalFamilies(spec.goal) ?? (family ? [family] : []);
  const rank = (d: DrillCandidate) => {
    if (d.techniques.some((t) => picked.has(t))) return -1;
    if (spec.positionSlug && d.positions.includes(spec.positionSlug)) return 0;
    if (d.families.some((f) => families.includes(f))) return 1;
    if (d.positions.length === 0 && d.families.length === 0) return 2;
    return 3; // linked to something else: last resort
  };
  const fits = ctx.drills.filter(
    (d) =>
      categories.includes(d.category) &&
      d.isPlayable &&
      rulesetFits(d.ruleset, spec.ruleset) &&
      BELT_RANK[d.minBelt] <= BELT_RANK[ctx.belt] &&
      (spec.mode === 'PARTNER' || d.mode === 'SOLO'),
  );
  return shuffle(fits, random)
    .map((d) => ({ d, r: rank(d) }))
    .filter((x) => !strict || x.r < 3)
    .sort((x, y) => x.r - y.r)
    .map((x) => x.d);
}

/** Fill `seconds` with exercises in order, skipping any that would overrun by much. */
function fill(
  phase: PlanPhase,
  ranked: DrillCandidate[],
  seconds: number,
  fallbackTitle: string,
): PlanBlockView[] {
  const blocks: PlanBlockView[] = [];
  let left = seconds;
  for (const d of ranked) {
    if (left < 60) break;
    const length = drillSeconds(d);
    if (length > left + 30) continue;
    blocks.push(drillBlock(phase, d));
    left -= length;
  }
  if (left >= 60) blocks.push(customBlock(phase, fallbackTitle, left, null));
  return blocks;
}

/** Technique preferences for a day of a cycle: attack, then defense, then anything. */
function dayBias(spec: PlanSpec, index: number): TechniqueType[] | null {
  if (spec.kind !== 'CYCLE' || spec.goal !== 'POSITION') return null;
  return [ATTACK, DEFENSE, null][index % 3] ?? null;
}

function eligibleTechniques(ctx: GeneratorContext, spec: PlanSpec): TechniqueCandidate[] {
  const userRank = BELT_RANK[ctx.belt];
  return ctx.techniques.filter((t) => {
    if (!rulesetFits(t.ruleset, spec.ruleset)) return false;
    if (BELT_RANK[t.belt] > userRank + 1) return false;
    if (spec.mode === 'SOLO' && !SHADOWABLE.includes(t.type)) return false;
    switch (spec.goal) {
      case 'ESCAPES':
        return t.type === 'ESCAPE';
      case 'SUBMISSIONS':
        return t.type === 'SUBMISSION';
      case 'TAKEDOWN_DEFENSE':
        return t.family === 'standing';
      default:
        return true;
    }
  });
}

/**
 * Pick `count` techniques: closest to the focus first, favorites up, anything logged recently
 * or already used in this cycle down, at most one from the next belt, at most
 * MAX_LOCKED_PER_SESSION the athlete cannot open, and the types spread out.
 */
export function pickTechniques(
  ctx: GeneratorContext,
  spec: PlanSpec,
  count: number,
  used: Set<string>,
  random: () => number,
  bias: TechniqueType[] | null = null,
): TechniqueCandidate[] {
  const userRank = BELT_RANK[ctx.belt];
  const family = familyOf(ctx, spec.positionSlug);
  const score = (t: TechniqueCandidate) => {
    let s = random() * 2;
    if (spec.goal === 'POSITION') {
      if (t.positionSlug === spec.positionSlug) s += 10;
      else if (family && t.family === family) s += 4;
      else s -= 20;
    }
    if (bias?.includes(t.type)) s += 3;
    if (t.favorite) s += 2;
    if (t.recent) s -= 4;
    if (used.has(t.id)) s -= 8;
    if (BELT_RANK[t.belt] > userRank) s -= 3;
    return s;
  };
  const ranked = eligibleTechniques(ctx, spec)
    .map((t) => ({ t, s: score(t) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.t);

  // Spread across types: take the best of each type in turn.
  const byType = new Map<TechniqueType, TechniqueCandidate[]>();
  for (const t of ranked) byType.set(t.type, [...(byType.get(t.type) ?? []), t]);
  const typeOrder = [...byType.keys()];

  const picked: TechniqueCandidate[] = [];
  let locked = 0;
  let stretch = 0;
  while (picked.length < count && typeOrder.some((type) => (byType.get(type)?.length ?? 0) > 0)) {
    for (const type of typeOrder) {
      if (picked.length >= count) break;
      const queue = byType.get(type)!;
      while (queue.length > 0) {
        const t = queue.shift()!;
        const isStretch = BELT_RANK[t.belt] > userRank;
        if (!t.isPlayable && locked >= MAX_LOCKED_PER_SESSION) continue;
        if (isStretch && stretch >= 1) continue;
        picked.push(t);
        if (!t.isPlayable) locked += 1;
        if (isStretch) stretch += 1;
        break;
      }
    }
  }
  return picked;
}

function techniqueBlock(t: TechniqueCandidate, seconds: number, solo: boolean): PlanBlockView {
  // Partners take turns, so a partner block is two rounds: one each.
  const rounds = solo ? 1 : 2;
  return {
    phase: 'TECHNIQUE',
    kind: 'technique',
    slug: t.slug,
    title: t.name,
    seconds,
    rounds,
    workSeconds: Math.floor(seconds / rounds),
    restSeconds: 0,
    perSide: false,
    reps: null,
    note: solo
      ? 'Shadow-drill it: walk through every step alone, slowly.'
      : 'Swap roles each round.',
    techniqueType: t.type,
    animationSlug: null,
    accessTier: t.accessTier,
    isPlayable: t.isPlayable,
  };
}

/** Split `total` seconds into `n` blocks of whole minutes that add up exactly. */
function split(total: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n / 60) * 60;
  const parts = Array.from({ length: n }, () => base);
  parts[n - 1] = total - base * (n - 1);
  return parts;
}

function sessionTitle(ctx: GeneratorContext, spec: PlanSpec, minutes: number): string {
  const focus =
    spec.goal === 'POSITION'
      ? (ctx.positions.find((p) => p.slug === spec.positionSlug)?.name ?? 'Position')
      : {
          GENERAL: 'All-round',
          ESCAPES: 'Escapes',
          SUBMISSIONS: 'Submissions',
          TAKEDOWN_DEFENSE: 'Takedown defense',
          COMPETITION_PREP: 'Competition prep',
          POSITION: 'Position',
        }[spec.goal];
  return `${focus} · ${minutes} min`;
}

export function buildSession(
  ctx: GeneratorContext,
  spec: PlanSpec,
  options: { index: number; progress: number; minutes: number; used: Set<string> },
): PlanSessionView {
  const random = rng(spec.seed + options.index * 7919);
  const total = options.minutes * 60;
  const share = budget(options.minutes, spec.mode, spec.goal, options.progress);
  const solo = spec.mode === 'SOLO';

  // Techniques first, on the time the other phases nominally leave, so the warm-up and the
  // drills can be the ones written for them.
  const nominal = Math.max(120, total - (share.warmup + share.situational + share.cooldown) * 60);
  const picks = solo
    ? pickTechniques(
        ctx,
        spec,
        Math.min(2, Math.floor(nominal / 60 / MINUTES_PER_TECHNIQUE)),
        options.used,
        random,
        dayBias(spec, options.index),
      )
    : pickTechniques(
        ctx,
        spec,
        clamp(Math.floor(nominal / 60 / MINUTES_PER_TECHNIQUE), 1, MAX_TECHNIQUES),
        options.used,
        random,
        dayBias(spec, options.index),
      );
  picks.forEach((t) => options.used.add(t.id));
  const picked = new Set(picks.map((t) => t.slug));

  const warmup = fill(
    'WARMUP',
    rankDrills(ctx, ['WARMUP'], spec, random, false, picked),
    share.warmup * 60,
    CUSTOM_TITLES.warmup,
  );

  let situational: PlanBlockView[] = [];
  if (!solo && share.situational > 0) {
    const seconds = share.situational * 60;
    const drill = rankDrills(ctx, ['SITUATIONAL'], spec, random, true, picked)[0];
    const work = drill?.workSeconds ?? SPARRING_WORK;
    const rest = drill?.restSeconds ?? SPARRING_REST;
    const rounds = Math.max(1, Math.round(seconds / (work + rest)));
    const position = ctx.positions.find((p) => p.slug === spec.positionSlug)?.name ?? null;
    situational = [
      drill
        ? { ...drillBlock('SITUATIONAL', drill), rounds, seconds: rounds * (work + rest) }
        : customBlock(
            'SITUATIONAL',
            CUSTOM_TITLES.sparring,
            rounds * (work + rest),
            position,
            work,
            rest,
            rounds,
          ),
    ];
  }

  const cooldown =
    share.cooldown > 0
      ? fill(
          'COOLDOWN',
          rankDrills(ctx, ['COOLDOWN', 'MOBILITY'], spec, random),
          share.cooldown * 60,
          CUSTOM_TITLES.cooldown,
        )
      : [];

  const sum = (blocks: PlanBlockView[]) => blocks.reduce((s, b) => s + b.seconds, 0);
  const techniqueSeconds = Math.max(120, total - sum(warmup) - sum(situational) - sum(cooldown));

  const technique: PlanBlockView[] = [];
  if (solo) {
    // Solo: up to two shadow-drilled techniques, then solo movements for the rest, the ones
    // written for those techniques first.
    let left = techniqueSeconds;
    for (const t of picks) {
      technique.push(techniqueBlock(t, 4 * 60, true));
      left -= 4 * 60;
    }
    technique.push(
      ...fill(
        'TECHNIQUE',
        rankDrills(ctx, ['SOLO_MOVEMENT'], spec, random, false, picked),
        left,
        CUSTOM_TITLES.solo,
      ).map((b) => ({ ...b, phase: 'TECHNIQUE' as const })),
    );
  } else {
    // A partner drill written for one of the techniques, when there is one and time for it.
    const drill = rankDrills(ctx, ['PARTNER_DRILL'], spec, random, true, picked).find((d) =>
      d.techniques.some((t) => picked.has(t)),
    );
    const drillBlockView =
      drill && techniqueSeconds - drillSeconds(drill) >= picks.length * 4 * 60
        ? drillBlock('TECHNIQUE', drill)
        : null;
    const forTechniques = techniqueSeconds - (drillBlockView?.seconds ?? 0);
    const lengths = split(forTechniques, picks.length);
    picks.forEach((t, i) => technique.push(techniqueBlock(t, lengths[i]!, false)));
    if (drillBlockView) technique.push(drillBlockView);
    if (picks.length === 0) {
      technique.push(customBlock('TECHNIQUE', CUSTOM_TITLES.sparring, techniqueSeconds, null));
    }
  }

  const blocks = [...warmup, ...technique, ...situational, ...cooldown];
  return {
    id: null,
    week: 1,
    day: 1,
    title: sessionTitle(ctx, spec, options.minutes),
    minutes: Math.round(sum(blocks) / 60),
    completedAt: null,
    blocks,
  };
}

/** Round to a session length the builder offers, never below 15. */
function roundMinutes(m: number): number {
  return Math.max(15, Math.round(m / 15) * 15);
}

export function generatePlan(ctx: GeneratorContext, spec: PlanSpec): PlanView {
  const weeks = spec.kind === 'CYCLE' ? (spec.weeks ?? 4) : 1;
  const perWeek = spec.kind === 'CYCLE' ? (spec.sessionsPerWeek ?? 3) : 1;
  const used = new Set<string>();
  const sessions: PlanSessionView[] = [];

  for (let w = 1; w <= weeks; w += 1) {
    const progress = weeks > 1 ? (w - 1) / (weeks - 1) : 0;
    // Competition prep tapers in its last week: shorter sessions, same sharpness.
    const taper = spec.goal === 'COMPETITION_PREP' && weeks > 1 && w === weeks;
    const minutes = taper ? roundMinutes(spec.minutes * 0.7) : spec.minutes;
    for (let d = 1; d <= perWeek; d += 1) {
      const index = sessions.length;
      const session = buildSession(ctx, spec, { index, progress, minutes, used });
      sessions.push({
        ...session,
        week: w,
        day: d,
        title: spec.kind === 'CYCLE' ? `Week ${w} · Day ${d}` : session.title,
      });
    }
  }

  const position = spec.positionSlug
    ? (ctx.positions.find((p) => p.slug === spec.positionSlug) ?? null)
    : null;
  return {
    id: null,
    title:
      spec.kind === 'CYCLE'
        ? `${sessionTitle(ctx, spec, spec.minutes).split(' · ')[0]} · ${weeks} weeks`
        : sessions[0]!.title,
    kind: spec.kind,
    goal: spec.goal,
    position: position ? { slug: position.slug, name: position.name } : null,
    minutes: spec.minutes,
    weeks,
    sessionsPerWeek: perWeek,
    mode: spec.mode,
    ruleset: spec.ruleset,
    belt: ctx.belt,
    seed: spec.seed,
    createdAt: null,
    sessions,
    lockedBlocks: sessions.reduce((n, s) => n + s.blocks.filter((b) => !b.isPlayable).length, 0),
  };
}
