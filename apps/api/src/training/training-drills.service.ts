import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  drillSeconds,
  type AccessTier,
  type TrainingDrillItem,
  type TrainingDrillQuery,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { isPlayable, unlocksAt } from '../entitlements/content-access';
import type { DrillCandidate } from './plan-generator';

/** The same release rule as techniques (content-access.ts visibleWhere), for exercises. */
export function drillVisibleWhere(now: Date = new Date()): Prisma.TrainingDrillWhereInput {
  return {
    status: 'PUBLISHED',
    OR: [{ publishedAt: { lte: now } }, { earlyAccessFrom: { not: null, lte: now } }],
  };
}

export const drillSelect = {
  id: true,
  slug: true,
  name: true,
  category: true,
  mode: true,
  ruleset: true,
  minBelt: true,
  intensity: true,
  summary: true,
  cues: true,
  workSeconds: true,
  restSeconds: true,
  rounds: true,
  perSide: true,
  animationSlug: true,
  accessTier: true,
  publishedAt: true,
  earlyAccessFrom: true,
  earlyAccessTier: true,
  links: {
    select: {
      family: true,
      position: { select: { slug: true } },
      technique: { select: { slug: true } },
    },
  },
} satisfies Prisma.TrainingDrillSelect;

type DrillRow = Prisma.TrainingDrillGetPayload<{ select: typeof drillSelect }>;

function linkLists(row: DrillRow) {
  return {
    positions: row.links.flatMap((l) => (l.position ? [l.position.slug] : [])),
    families: row.links.flatMap((l) => (l.family ? [l.family] : [])),
    techniques: row.links.flatMap((l) => (l.technique ? [l.technique.slug] : [])),
  };
}

export function toDrillItem(row: DrillRow, tier: AccessTier, now: Date): TrainingDrillItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    mode: row.mode,
    ruleset: row.ruleset,
    minBelt: row.minBelt,
    intensity: row.intensity,
    summary: row.summary,
    cues: row.cues,
    workSeconds: row.workSeconds,
    restSeconds: row.restSeconds,
    rounds: row.rounds,
    perSide: row.perSide,
    totalSeconds: drillSeconds(row),
    animationSlug: row.animationSlug,
    ...linkLists(row),
    accessTier: row.accessTier,
    isPlayable: isPlayable(row, tier, now),
    unlocksAt: unlocksAt(row, tier, now),
  };
}

@Injectable()
export class TrainingDrillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async list(query: TrainingDrillQuery, userId: string | null): Promise<TrainingDrillItem[]> {
    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();
    const conditions: Prisma.TrainingDrillWhereInput[] = [drillVisibleWhere(now)];
    if (query.category) conditions.push({ category: query.category });
    if (query.mode) conditions.push({ mode: query.mode });
    if (query.ruleset && query.ruleset !== 'BOTH') {
      conditions.push({ ruleset: { in: [query.ruleset, 'BOTH'] } });
    }
    if (query.positionSlug) {
      const position = await this.prisma.position.findUnique({
        where: { slug: query.positionSlug },
        select: { family: true },
      });
      conditions.push({
        OR: [
          { links: { none: {} } },
          { links: { some: { position: { slug: query.positionSlug } } } },
          ...(position ? [{ links: { some: { family: position.family } } }] : []),
        ],
      });
    }
    if (query.techniqueSlug) {
      conditions.push({ links: { some: { technique: { slug: query.techniqueSlug } } } });
    }
    const rows = await this.prisma.trainingDrill.findMany({
      where: { AND: conditions },
      select: drillSelect,
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map((row) => toDrillItem(row, tier, now));
  }

  async detail(slug: string, userId: string | null): Promise<TrainingDrillItem> {
    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();
    const row = await this.prisma.trainingDrill.findFirst({
      where: { AND: [drillVisibleWhere(now), { slug }] },
      select: drillSelect,
    });
    if (!row) throw new NotFoundException('No such exercise');
    return toDrillItem(row, tier, now);
  }

  /** Every visible exercise, shaped for the plan generator. */
  async candidates(tier: AccessTier): Promise<DrillCandidate[]> {
    const now = new Date();
    const rows = await this.prisma.trainingDrill.findMany({
      where: drillVisibleWhere(now),
      select: drillSelect,
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => {
      const item = toDrillItem(row, tier, now);
      return {
        id: item.id,
        slug: item.slug,
        name: item.name,
        category: item.category,
        mode: item.mode,
        ruleset: item.ruleset,
        minBelt: item.minBelt,
        workSeconds: item.workSeconds,
        restSeconds: item.restSeconds,
        rounds: item.rounds,
        perSide: item.perSide,
        animationSlug: item.animationSlug,
        positions: item.positions,
        families: item.families,
        techniques: item.techniques,
        accessTier: item.accessTier,
        isPlayable: item.isPlayable,
      };
    });
  }
}
