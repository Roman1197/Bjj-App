import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  drillSeconds,
  type AccessTier,
  type Belt,
  type CompletePlanSessionInput,
  type GenerateCycleInput,
  type GenerateSessionInput,
  type PlanBlockView,
  type PlanGoal,
  type PlanListItem,
  type PlanView,
  type SavePlanInput,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { isPlayable, visibleWhere } from '../entitlements/content-access';
import {
  generatePlan,
  type GeneratorContext,
  type PlanSpec,
  type TechniqueCandidate,
} from './plan-generator';
import { TrainingDrillsService } from './training-drills.service';

/** How far back a logged technique counts as "trained recently". */
const RECENT_DAYS = 14;

/** Five belts, three levels: a technique without a belt tag gets the first belt of its level. */
const BELT_BY_LEVEL: Record<string, Belt> = {
  FUNDAMENTAL: 'WHITE',
  INTERMEDIATE: 'BLUE',
  ADVANCED: 'BROWN',
};
const BELT_BY_TAG: Record<string, Belt> = {
  'white-belt': 'WHITE',
  'blue-belt': 'BLUE',
  'purple-belt': 'PURPLE',
  'brown-belt': 'BROWN',
  'black-belt': 'BLACK',
};

const releaseSelect = {
  accessTier: true,
  publishedAt: true,
  earlyAccessFrom: true,
  earlyAccessTier: true,
} as const;

const planInclude = {
  focusPosition: { select: { slug: true, name: true } },
  sessions: {
    orderBy: [{ week: 'asc' }, { day: 'asc' }],
    include: {
      blocks: {
        orderBy: { sortOrder: 'asc' },
        include: {
          drill: {
            select: {
              slug: true,
              workSeconds: true,
              restSeconds: true,
              perSide: true,
              animationSlug: true,
              ...releaseSelect,
            },
          },
          technique: { select: { slug: true, type: true, ...releaseSelect } },
        },
      },
    },
  },
} satisfies Prisma.TrainingPlanInclude;

type PlanRow = Prisma.TrainingPlanGetPayload<{ include: typeof planInclude }>;

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly drills: TrainingDrillsService,
  ) {}

  // ───────────────────────────── Generating ─────────────────────────────

  async generateSession(input: GenerateSessionInput, userId: string | null): Promise<PlanView> {
    return this.generate({ ...input, kind: 'SESSION' }, userId);
  }

  async generateCycle(input: GenerateCycleInput, userId: string): Promise<PlanView> {
    return this.generate({ ...input, kind: 'CYCLE' }, userId);
  }

  private async generate(
    input: Omit<PlanSpec, 'seed'> & { seed?: number | undefined },
    userId: string | null,
  ): Promise<PlanView> {
    if (input.positionSlug) {
      const exists = await this.prisma.position.count({ where: { slug: input.positionSlug } });
      if (!exists) throw new BadRequestException(`No position "${input.positionSlug}"`);
    }
    const ctx = await this.context(userId);
    return generatePlan(ctx, { ...input, seed: input.seed ?? randomInt(2_147_483_647) });
  }

  /** Everything the generator reads, for this athlete. */
  async context(userId: string | null): Promise<GeneratorContext> {
    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();
    const since = new Date(now.getTime() - RECENT_DAYS * 86_400_000);

    const [profile, positions, drills, techniques, favorites, recent] = await Promise.all([
      userId ? this.prisma.profile.findUnique({ where: { userId }, select: { belt: true } }) : null,
      this.prisma.position.findMany({ select: { slug: true, name: true, family: true } }),
      this.drills.candidates(tier),
      this.prisma.technique.findMany({
        where: visibleWhere(now),
        select: {
          id: true,
          slug: true,
          name: true,
          type: true,
          level: true,
          ruleset: true,
          ...releaseSelect,
          position: { select: { slug: true, family: true } },
          tags: { select: { tag: { select: { slug: true, kind: true } } } },
        },
      }),
      userId
        ? this.prisma.favorite.findMany({ where: { userId }, select: { techniqueId: true } })
        : [],
      userId
        ? this.prisma.trainingSessionEntry.findMany({
            where: { session: { userId, date: { gte: since } }, techniqueId: { not: null } },
            select: { techniqueId: true },
          })
        : [],
    ]);

    const favoriteIds = new Set(favorites.map((f) => f.techniqueId));
    const recentIds = new Set(recent.map((r) => r.techniqueId));
    return {
      belt: profile?.belt ?? 'WHITE',
      positions,
      drills,
      techniques: techniques.map(
        (t): TechniqueCandidate => ({
          id: t.id,
          slug: t.slug,
          name: t.name,
          type: t.type,
          ruleset: t.ruleset,
          belt:
            t.tags.map((x) => BELT_BY_TAG[x.tag.slug]).find((b) => b !== undefined) ??
            BELT_BY_LEVEL[t.level] ??
            'WHITE',
          positionSlug: t.position?.slug ?? null,
          family: t.position?.family ?? null,
          accessTier: t.accessTier,
          isPlayable: isPlayable(t, tier, now),
          favorite: favoriteIds.has(t.id),
          recent: recentIds.has(t.id),
        }),
      ),
    };
  }

  // ───────────────────────────── Saved plans ─────────────────────────────

  async save(userId: string, input: SavePlanInput): Promise<PlanView> {
    const blocks = input.sessions.flatMap((s) => s.blocks);
    const drillSlugs = [...new Set(blocks.filter((b) => b.kind === 'drill').map((b) => b.slug!))];
    const techniqueSlugs = [
      ...new Set(blocks.filter((b) => b.kind === 'technique').map((b) => b.slug!)),
    ];
    if (blocks.some((b) => b.kind !== 'custom' && !b.slug)) {
      throw new BadRequestException('Every drill and technique block needs its slug');
    }

    const [profile, position, drills, techniques] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId }, select: { belt: true } }),
      input.positionSlug
        ? this.prisma.position.findUnique({
            where: { slug: input.positionSlug },
            select: { id: true },
          })
        : null,
      this.prisma.trainingDrill.findMany({
        where: { slug: { in: drillSlugs } },
        select: { id: true, slug: true },
      }),
      this.prisma.technique.findMany({
        where: { slug: { in: techniqueSlugs }, deletedAt: null },
        select: { id: true, slug: true },
      }),
    ]);
    const drillId = new Map(drills.map((d) => [d.slug, d.id]));
    const techniqueId = new Map(techniques.map((t) => [t.slug, t.id]));
    const missing = [
      ...drillSlugs.filter((s) => !drillId.has(s)),
      ...techniqueSlugs.filter((s) => !techniqueId.has(s)),
    ];
    if (missing.length > 0) throw new BadRequestException(`Unknown content: ${missing.join(', ')}`);
    if (input.positionSlug && !position) {
      throw new BadRequestException(`No position "${input.positionSlug}"`);
    }

    const plan = await this.prisma.trainingPlan.create({
      data: {
        userId,
        title: input.title,
        kind: input.kind,
        goal: input.goal,
        focusPositionId: position?.id ?? null,
        minutes: input.minutes,
        weeks: input.weeks,
        sessionsPerWeek: input.sessionsPerWeek,
        mode: input.mode,
        ruleset: input.ruleset,
        belt: profile?.belt ?? 'WHITE',
        seed: input.seed,
        sessions: {
          create: input.sessions.map((s) => ({
            week: s.week,
            day: s.day,
            title: s.title,
            minutes: s.minutes,
            blocks: {
              create: s.blocks.map((b, i) => ({
                sortOrder: i,
                phase: b.phase,
                drillId: b.kind === 'drill' ? drillId.get(b.slug!) : null,
                techniqueId: b.kind === 'technique' ? techniqueId.get(b.slug!) : null,
                title: b.title,
                seconds: b.seconds,
                rounds: b.rounds,
                reps: b.reps,
                note: b.note,
              })),
            },
          })),
        },
      },
      select: { id: true },
    });
    return this.detail(userId, plan.id);
  }

  async list(userId: string): Promise<PlanListItem[]> {
    const plans = await this.prisma.trainingPlan.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        kind: true,
        goal: true,
        minutes: true,
        weeks: true,
        createdAt: true,
        sessions: { select: { completedAt: true } },
      },
    });
    return plans.map((p) => ({
      id: p.id,
      title: p.title,
      kind: p.kind,
      goal: p.goal as PlanGoal,
      minutes: p.minutes,
      weeks: p.weeks,
      sessionsTotal: p.sessions.length,
      sessionsDone: p.sessions.filter((s) => s.completedAt !== null).length,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  async detail(userId: string, id: string): Promise<PlanView> {
    const plan = await this.prisma.trainingPlan.findFirst({
      where: { id, userId },
      include: planInclude,
    });
    if (!plan) throw new NotFoundException('No such plan');
    const tier = await this.entitlements.effectiveTier(userId);
    return toPlanView(plan, tier, new Date());
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.trainingPlan.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('No such plan');
  }

  /**
   * Marks a session done and writes it to the training log, so plans feed the same stats and
   * streaks as a session logged by hand.
   */
  async completeSession(
    userId: string,
    sessionId: string,
    input: CompletePlanSessionInput,
  ): Promise<{ trainingSessionId: string }> {
    const session = await this.prisma.planSession.findFirst({
      where: { id: sessionId, plan: { userId } },
      include: { plan: { select: { ruleset: true } }, blocks: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!session) throw new NotFoundException('No such session');
    if (session.completedAt) throw new ConflictException('This session is already done');

    return this.prisma.$transaction(async (tx) => {
      const log = await tx.trainingSession.create({
        data: {
          userId,
          date: input.date ? new Date(input.date) : new Date(),
          minutes: session.minutes,
          // The log records what was trained; a plan open to both is logged as gi.
          ruleset: session.plan.ruleset === 'NOGI' ? 'NOGI' : 'GI',
          rounds: session.blocks
            .filter((b) => b.phase === 'SITUATIONAL')
            .reduce((n, b) => n + b.rounds, 0),
          intensity: input.intensity,
          notes: input.notes ?? session.title,
          entries: {
            create: session.blocks
              .filter((b) => b.phase === 'TECHNIQUE')
              .slice(0, 30)
              .map((b) => ({ techniqueId: b.techniqueId, label: b.techniqueId ? null : b.title })),
          },
        },
        select: { id: true },
      });
      await tx.planSession.update({
        where: { id: session.id },
        data: { completedAt: new Date(), trainingSessionId: log.id },
      });
      return { trainingSessionId: log.id };
    });
  }
}

export function toPlanView(plan: PlanRow, tier: AccessTier, now: Date): PlanView {
  const sessions = plan.sessions.map((s) => ({
    id: s.id,
    week: s.week,
    day: s.day,
    title: s.title,
    minutes: s.minutes,
    completedAt: s.completedAt?.toISOString() ?? null,
    blocks: s.blocks.map((b): PlanBlockView => {
      const content = b.drill ?? b.technique;
      const work = b.drill ? b.drill.workSeconds : Math.floor(b.seconds / Math.max(1, b.rounds));
      return {
        phase: b.phase,
        kind: b.drill ? 'drill' : b.technique ? 'technique' : 'custom',
        slug: b.drill?.slug ?? b.technique?.slug ?? null,
        title: b.title,
        seconds: b.drill ? drillSeconds({ ...b.drill, rounds: b.rounds }) : b.seconds,
        rounds: b.rounds,
        workSeconds: work,
        restSeconds: b.drill?.restSeconds ?? 0,
        perSide: b.drill?.perSide ?? false,
        reps: b.reps,
        note: b.note,
        techniqueType: b.technique?.type ?? null,
        animationSlug: b.drill?.animationSlug ?? null,
        accessTier: content?.accessTier ?? 'FREE',
        isPlayable: content ? isPlayable(content, tier, now) : true,
      };
    }),
  }));
  return {
    id: plan.id,
    title: plan.title,
    kind: plan.kind,
    goal: plan.goal as PlanGoal,
    position: plan.focusPosition,
    minutes: plan.minutes,
    weeks: plan.weeks,
    sessionsPerWeek: plan.sessionsPerWeek,
    mode: plan.mode,
    ruleset: plan.ruleset,
    belt: plan.belt,
    seed: plan.seed,
    createdAt: plan.createdAt.toISOString(),
    sessions,
    lockedBlocks: sessions.reduce((n, s) => n + s.blocks.filter((b) => !b.isPlayable).length, 0),
  };
}
