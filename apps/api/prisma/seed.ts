/**
 * Seeds the taxonomy and a small, realistic catalog so a fresh clone has something to show.
 * Idempotent — safe to re-run. `pnpm --filter @bjj/api seed`
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const POSITIONS = [
  { slug: 'closed-guard', name: 'Closed Guard', family: 'guard', sortOrder: 1 },
  { slug: 'half-guard', name: 'Half Guard', family: 'guard', sortOrder: 2 },
  { slug: 'open-guard', name: 'Open Guard', family: 'guard', sortOrder: 3 },
  { slug: 'de-la-riva', name: 'De La Riva', family: 'guard', sortOrder: 4 },
  { slug: 'butterfly-guard', name: 'Butterfly Guard', family: 'guard', sortOrder: 5 },
  { slug: 'mount', name: 'Mount', family: 'top', sortOrder: 1 },
  { slug: 'side-control', name: 'Side Control', family: 'top', sortOrder: 2 },
  { slug: 'knee-on-belly', name: 'Knee on Belly', family: 'top', sortOrder: 3 },
  { slug: 'north-south', name: 'North-South', family: 'top', sortOrder: 4 },
  { slug: 'back-control', name: 'Back Control', family: 'back', sortOrder: 1 },
  { slug: 'turtle', name: 'Turtle', family: 'back', sortOrder: 2 },
  { slug: 'standing', name: 'Standing', family: 'standing', sortOrder: 1 },
];

const TAGS = [
  { slug: 'ibjjf-legal', name: 'IBJJF legal', kind: 'competition' },
  { slug: 'leg-lock', name: 'Leg lock', kind: 'style' },
  { slug: 'pressure', name: 'Pressure', kind: 'style' },
  { slug: 'for-smaller-grapplers', name: 'For smaller grapplers', kind: 'bodytype' },
  { slug: 'self-defence', name: 'Self defence', kind: 'general' },
];

const TECHNIQUES = [
  {
    slug: 'armbar-from-closed-guard',
    name: 'Armbar from Closed Guard',
    aliases: ['juji gatame', 'cross armbar'],
    type: 'SUBMISSION',
    level: 'FUNDAMENTAL',
    position: 'closed-guard',
    accessTier: 'FREE',
    summary: 'The first submission every white belt should own from closed guard.',
    keyDetails: [
      'Break the posture before you break the grip',
      'Angle off 90 degrees — do not attack straight on',
      'Clamp your knees and pinch the elbow to your chest',
    ],
    commonMistakes: ['Attacking without breaking posture', 'Crossing the feet instead of squeezing the knees'],
  },
  {
    slug: 'triangle-choke-from-closed-guard',
    name: 'Triangle Choke from Closed Guard',
    aliases: ['sankaku jime'],
    type: 'SUBMISSION',
    level: 'FUNDAMENTAL',
    position: 'closed-guard',
    accessTier: 'FREE',
    summary: 'Same setup as the armbar — the other half of the fundamental attack pair.',
    keyDetails: ['Control the far arm across', 'Cut the angle before you lock', 'Curl the legs down, do not just squeeze'],
    commonMistakes: ['Locking the ankle instead of the knee crease', 'Leaving the far arm inside'],
  },
  {
    slug: 'scissor-sweep',
    name: 'Scissor Sweep',
    aliases: [],
    type: 'SWEEP',
    level: 'FUNDAMENTAL',
    position: 'closed-guard',
    accessTier: 'FREE',
    summary: 'The sweep that teaches the off-balancing every other sweep depends on.',
    keyDetails: ['Collar and sleeve grips first', 'Load their weight onto the shin', 'Pull the sleeve across your body'],
    commonMistakes: ['Pushing instead of chopping with the bottom leg'],
  },
  {
    slug: 'knee-cut-pass',
    name: 'Knee Cut Pass',
    aliases: ['knee slice'],
    type: 'PASS',
    level: 'INTERMEDIATE',
    position: 'half-guard',
    accessTier: 'PRO',
    summary: 'The highest-percentage pass in modern competition, gi or no-gi.',
    keyDetails: ['Kill the underhook battle first', 'Shoulder pressure into the jaw line', 'Slice slowly — do not jump to the far side'],
    commonMistakes: ['Cutting without controlling the far arm', 'Letting them get the underhook and come up'],
  },
  {
    slug: 'back-escape-shoulder-walk',
    name: 'Back Escape — Shoulder Walk',
    aliases: [],
    type: 'ESCAPE',
    level: 'INTERMEDIATE',
    position: 'back-control',
    accessTier: 'PRO',
    summary: 'Escaping the back before the choke, not after.',
    keyDetails: ['Two hands on one arm', 'Walk your shoulders to the mat on the trapped side', 'Never escape to the hook side'],
    commonMistakes: ['Defending the neck only and ignoring hip position'],
  },
  {
    slug: 'heel-hook-from-ashi-garami',
    name: 'Heel Hook from Ashi Garami',
    aliases: ['outside heel hook'],
    type: 'SUBMISSION',
    level: 'ADVANCED',
    position: 'open-guard',
    accessTier: 'ELITE',
    summary: 'Entry, control and finish mechanics — with the safety rules first.',
    keyDetails: ['Control the knee line before touching the heel', 'Rotate, never yank', 'Tap early in training — knees do not heal'],
    commonMistakes: ['Attacking the heel without killing the knee line'],
  },
];

async function main(): Promise<void> {
  for (const position of POSITIONS) {
    await prisma.position.upsert({
      where: { slug: position.slug },
      create: position,
      update: position,
    });
  }

  for (const tag of TAGS) {
    await prisma.tag.upsert({ where: { slug: tag.slug }, create: tag, update: tag });
  }

  const positionIds = new Map(
    (await prisma.position.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]),
  );

  for (const t of TECHNIQUES) {
    const { position, ...rest } = t;
    await prisma.technique.upsert({
      where: { slug: t.slug },
      create: {
        ...rest,
        type: rest.type as never,
        level: rest.level as never,
        accessTier: rest.accessTier as never,
        positionId: positionIds.get(position) ?? null,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
      update: {},
    });
  }

  // The technique graph: armbar and triangle are each other's follow-ups.
  const [armbar, triangle, scissor] = await Promise.all([
    prisma.technique.findUniqueOrThrow({ where: { slug: 'armbar-from-closed-guard' } }),
    prisma.technique.findUniqueOrThrow({ where: { slug: 'triangle-choke-from-closed-guard' } }),
    prisma.technique.findUniqueOrThrow({ where: { slug: 'scissor-sweep' } }),
  ]);

  for (const relation of [
    { fromId: armbar.id, toId: triangle.id, kind: 'FOLLOW_UP' as const },
    { fromId: triangle.id, toId: armbar.id, kind: 'FOLLOW_UP' as const },
    { fromId: scissor.id, toId: armbar.id, kind: 'SETUP_FOR' as const },
  ]) {
    await prisma.techniqueRelation.upsert({
      where: { fromId_toId_kind: relation },
      create: relation,
      update: {},
    });
  }

  // Products mirror the SKUs configured in App Store Connect / Play Console / RevenueCat.
  const catalog = [
    { sku: 'pro_monthly', name: 'Pro — Monthly', grantsTier: 'PRO', amount: 999, interval: 'month' },
    { sku: 'pro_annual', name: 'Pro — Annual', grantsTier: 'PRO', amount: 7999, interval: 'year' },
    { sku: 'elite_monthly', name: 'Elite — Monthly', grantsTier: 'ELITE', amount: 1999, interval: 'month' },
    { sku: 'elite_annual', name: 'Elite — Annual', grantsTier: 'ELITE', amount: 15999, interval: 'year' },
  ];

  for (const item of catalog) {
    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      create: {
        sku: item.sku,
        kind: 'SUBSCRIPTION',
        name: item.name,
        grantsTier: item.grantsTier as never,
      },
      update: { name: item.name },
      select: { id: true },
    });

    for (const platform of ['app_store', 'play_store'] as const) {
      await prisma.price.upsert({
        where: { platform_platformPriceId: { platform, platformPriceId: item.sku } },
        create: {
          productId: product.id,
          platform,
          platformPriceId: item.sku,
          amountCents: item.amount,
          currency: 'EUR',
          interval: item.interval,
        },
        update: { amountCents: item.amount },
      });
    }
  }

  console.log(
    `Seeded ${POSITIONS.length} positions, ${TAGS.length} tags, ${TECHNIQUES.length} techniques, ${catalog.length} products`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
