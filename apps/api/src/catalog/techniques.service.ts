import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AccessTier,
  Page,
  TechniqueDetail,
  TechniqueListItem,
  TechniqueQuery,
} from '@bjj/shared';
import { buildPage, cursorArgs, takeWithProbe } from '../common/pagination';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import {
  isPlayable,
  playableWhere,
  unlocksAt,
  visibleWhere,
} from '../entitlements/content-access';

const listSelect = {
  id: true,
  slug: true,
  name: true,
  type: true,
  level: true,
  ruleset: true,
  accessTier: true,
  publishedAt: true,
  earlyAccessFrom: true,
  earlyAccessTier: true,
  position: { select: { slug: true, name: true } },
  video: { select: { thumbnailUrl: true, durationSeconds: true } },
} satisfies Prisma.TechniqueSelect;

type TechniqueRow = Prisma.TechniqueGetPayload<{ select: typeof listSelect }>;

@Injectable()
export class TechniquesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async list(query: TechniqueQuery, userId: string | null): Promise<Page<TechniqueListItem>> {
    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();

    // Composed with AND, never spread into one object: visibleWhere and the search clause BOTH
    // use `OR`, and spreading let the search overwrite the visibility gate — which leaked
    // unpublished content into search results.
    const conditions: Prisma.TechniqueWhereInput[] = [visibleWhere(now)];

    if (query.type) conditions.push({ type: query.type });
    if (query.level) conditions.push({ level: query.level });
    if (query.academyId) conditions.push({ academyId: query.academyId });
    if (query.positionSlug) conditions.push({ position: { slug: query.positionSlug } });
    if (query.tag) conditions.push({ tags: { some: { tag: { slug: query.tag } } } });
    // GI/NOGI content plus anything marked BOTH
    if (query.ruleset && query.ruleset !== 'BOTH') {
      conditions.push({ ruleset: { in: [query.ruleset, 'BOTH'] } });
    }
    if (query.q) conditions.push({ OR: searchClauses(query.q) });
    // "playableOnly" is a filter, never the default: locked items shown with a lock badge are
    // the conversion surface. It has to honour the release clock too, or the filter would
    // return early-access items this tier still cannot play.
    if (query.playableOnly) conditions.push(playableWhere(tier, now));

    const where: Prisma.TechniqueWhereInput = { AND: conditions };

    const rows = await this.prisma.technique.findMany({
      where,
      select: listSelect,
      orderBy: orderFor(query.sort),
      take: takeWithProbe(query.limit),
      ...cursorArgs(query.cursor),
    });

    const page = buildPage(rows, query.limit);
    return { items: page.items.map((row) => toListItem(row, tier, now)), nextCursor: page.nextCursor };
  }

  async detail(slug: string, userId: string | null): Promise<TechniqueDetail> {
    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();

    const technique = await this.prisma.technique.findFirst({
      where: { slug, ...visibleWhere(now) },
      select: {
        ...listSelect,
        summary: true,
        body: true,
        keyDetails: true,
        commonMistakes: true,
        aliases: true,
        videoId: true,
        video: { select: { thumbnailUrl: true, durationSeconds: true, previewUrl: true } },
        tags: { select: { tag: { select: { slug: true, name: true } } } },
        author: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } },
        relatedFrom: {
          where: { to: visibleWhere(now) },
          select: {
            kind: true,
            to: {
              select: {
                id: true,
                slug: true,
                name: true,
                type: true,
                accessTier: true,
                publishedAt: true,
                earlyAccessFrom: true,
                earlyAccessTier: true,
              },
            },
          },
        },
      },
    });

    if (!technique) throw new NotFoundException('Technique not found');

    // Fire-and-forget: a failed counter must never fail the request.
    void this.prisma.technique
      .update({ where: { id: technique.id }, data: { viewCount: { increment: 1 } } })
      .catch(() => undefined);

    const base = toListItem(technique, tier, now);

    return {
      ...base,
      summary: technique.summary,
      body: technique.body,
      keyDetails: technique.keyDetails,
      commonMistakes: technique.commonMistakes,
      aliases: technique.aliases,
      tags: technique.tags.map((t) => t.tag),
      author: technique.author
        ? {
            id: technique.author.id,
            displayName: technique.author.profile?.displayName ?? 'Coach',
            avatarUrl: technique.author.profile?.avatarUrl ?? null,
          }
        : null,
      related: technique.relatedFrom.map((rel) => ({
        kind: rel.kind,
        technique: {
          id: rel.to.id,
          slug: rel.to.slug,
          name: rel.to.name,
          type: rel.to.type,
          isPlayable: isPlayable(rel.to, tier, now),
        },
      })),
      videoId: technique.videoId,
      // Previews are always returned, even when locked — that is the point of a preview.
      previewUrl: technique.video?.previewUrl ?? null,
    };
  }
}

function toListItem(row: TechniqueRow, tier: AccessTier, now: Date): TechniqueListItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    level: row.level,
    ruleset: row.ruleset,
    position: row.position,
    thumbnailUrl: row.video?.thumbnailUrl ?? null,
    durationSeconds: row.video?.durationSeconds ?? null,
    accessTier: row.accessTier,
    isPlayable: isPlayable(row, tier, now),
    unlocksAt: unlocksAt(row, tier, now),
  };
}

function searchClauses(q: string): Prisma.TechniqueWhereInput[] {
  const term = q.trim();
  return [
    { name: { contains: term, mode: 'insensitive' } },
    { summary: { contains: term, mode: 'insensitive' } },
    { aliases: { has: term.toLowerCase() } },
  ];
}

/** Every ordering ends in `id` so keyset pagination stays deterministic. */
function orderFor(sort: TechniqueQuery['sort']): Prisma.TechniqueOrderByWithRelationInput[] {
  switch (sort) {
    case 'popular':
      return [{ viewCount: 'desc' }, { id: 'desc' }];
    case 'alphabetical':
      return [{ name: 'asc' }, { id: 'asc' }];
    case 'newest':
    default:
      // UUIDv7 ids are time-ordered, so this is "newest first" without touching publishedAt.
      return [{ id: 'desc' }];
  }
}
