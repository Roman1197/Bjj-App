/**
 * Seeds the taxonomy and a small, realistic catalog so a fresh clone has something to show.
 * Idempotent — safe to re-run. `pnpm --filter @bjj/api seed`
 */
import 'dotenv/config';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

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
      // Create-only: once a row exists the admin site owns it, and a rerun must not undo edits.
      update: {},
    });
  }

  for (const tag of TAGS) {
    await prisma.tag.upsert({ where: { slug: tag.slug }, create: tag, update: {} });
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

  await seedPrograms();

  console.log(
    `Seeded ${POSITIONS.length} positions, ${TAGS.length} tags, ${TECHNIQUES.length} techniques, ${catalog.length} products`,
  );
}

/**
 * Two programs so every access state on the program screen is reachable locally:
 * a PRO course with a free sample lesson, and an ELITE course inside an early-access window.
 */
async function seedPrograms(): Promise<void> {
  const techniquesBySlug = new Map(
    (await prisma.technique.findMany({ select: { id: true, slug: true } })).map((t) => [
      t.slug,
      t.id,
    ]),
  );

  const programs = [
    {
      slug: 'closed-guard-fundamentals',
      title: 'Closed Guard Fundamentals',
      subtitle: 'The three attacks every white belt needs',
      description:
        'Posture control, then the armbar/triangle/sweep trio that shares one setup. Drill these until they are reflexes.',
      level: 'FUNDAMENTAL',
      accessTier: 'PRO',
      publishedAt: new Date(),
      earlyAccessFrom: null,
      modules: [
        {
          title: 'Controlling the posture',
          summary: 'Nothing works until they cannot sit up',
          lessons: [
            {
              title: 'Breaking the posture',
              technique: 'armbar-from-closed-guard',
              notes: 'Heels down, knees pinched. Break the posture before you touch a grip.',
              drillMinutes: 5,
              isPreview: true, // the free sample that sells the rest
            },
            {
              title: 'Grip fighting from closed guard',
              technique: 'scissor-sweep',
              notes: 'Collar and sleeve. Whoever gets the grips first dictates the round.',
              drillReps: 30,
              isPreview: false,
            },
          ],
        },
        {
          title: 'The attack trio',
          summary: 'One setup, three finishes',
          lessons: [
            {
              title: 'Armbar',
              technique: 'armbar-from-closed-guard',
              notes: 'Cut the angle to 90 degrees. Squeeze the knees, do not cross the feet.',
              drillReps: 50,
              isPreview: false,
            },
            {
              title: 'Triangle when they pull the arm out',
              technique: 'triangle-choke-from-closed-guard',
              notes: 'Same angle as the armbar. Lock on the knee crease, then curl down.',
              drillReps: 50,
              isPreview: false,
            },
            {
              title: 'Scissor sweep when they posture back up',
              technique: 'scissor-sweep',
              notes: 'Load their weight onto the shin, chop with the bottom leg.',
              drillReps: 40,
              isPreview: false,
            },
          ],
        },
      ],
    },
    {
      slug: 'modern-leg-entanglements',
      title: 'Modern Leg Entanglements',
      subtitle: 'Ashi garami entries, control and finishes',
      description:
        'Safety rules first, then the knee-line control that makes every heel hook work. Advanced material — tap early.',
      level: 'ADVANCED',
      // The canonical drop from docs/MONETIZATION.md: a PRO program that ELITE gets two weeks
      // early. PRO members see it announced with a countdown, which is the upgrade prompt.
      accessTier: 'PRO',
      publishedAt: new Date(Date.now() + 14 * 86_400_000),
      earlyAccessFrom: new Date(),
      modules: [
        {
          title: 'Entries and safety',
          summary: null,
          lessons: [
            {
              title: 'Why the knee line comes first',
              technique: 'heel-hook-from-ashi-garami',
              notes: 'Control the knee before the heel. Rotate, never yank.',
              drillMinutes: 10,
              isPreview: false,
            },
          ],
        },
      ],
    },
  ] as const;

  for (const program of programs) {
    const existing = await prisma.program.findUnique({
      where: { slug: program.slug },
      select: { id: true },
    });
    // Re-runnable without duplicating modules: skip a program that is already seeded.
    if (existing) continue;

    await prisma.program.create({
      data: {
        slug: program.slug,
        title: program.title,
        subtitle: program.subtitle,
        description: program.description,
        level: program.level as never,
        accessTier: program.accessTier as never,
        status: 'PUBLISHED',
        publishedAt: program.publishedAt,
        earlyAccessFrom: program.earlyAccessFrom,
        earlyAccessTier: 'ELITE',
        modules: {
          create: program.modules.map((module, moduleIndex) => ({
            title: module.title,
            summary: module.summary,
            sortOrder: moduleIndex,
            lessons: {
              create: module.lessons.map((lesson, lessonIndex) => ({
                title: lesson.title,
                notes: lesson.notes,
                drillReps: 'drillReps' in lesson ? lesson.drillReps : null,
                drillMinutes: 'drillMinutes' in lesson ? lesson.drillMinutes : null,
                isPreview: lesson.isPreview,
                sortOrder: lessonIndex,
                techniqueId: techniquesBySlug.get(lesson.technique) ?? null,
              })),
            },
          })),
        },
      },
    });
  }

  const lessonCount = await prisma.lesson.count();
  console.log(`Seeded ${programs.length} programs (${lessonCount} lessons)`);

  await seedAdmin();
  await seedAppData();
}

/**
 * The drill animations and the content translations, which the admin site edits from then on.
 * Only what is missing is added: a drill, pose or translation that already exists is left as
 * the admin site has it.
 */
async function seedAppData(): Promise<void> {
  const drillsFile = process.env.DRILLS_FILE ?? resolve(__dirname, '../../kmp/drills/drills.json');
  if (existsSync(drillsFile)) {
    const library = JSON.parse(readFileSync(drillsFile, 'utf8')) as {
      poses: Record<string, object>;
      drills: Array<{ id: string; kind: string; title: string; steps: object[] }>;
    };
    await prisma.drillPose.createMany({
      data: Object.entries(library.poses).map(([name, data]) => ({ name, data })),
      skipDuplicates: true,
    });
    await prisma.drill.createMany({
      data: library.drills.map((d, i) => ({ slug: d.id, kind: d.kind, title: d.title, steps: d.steps, sortOrder: i })),
      skipDuplicates: true,
    });
    console.log(`Drills: ${await prisma.drill.count()} (${await prisma.drillPose.count()} base poses)`);
  } else {
    console.log(`No drills file at ${drillsFile}; skipped the drills`);
  }

  const translations = JSON.parse(
    readFileSync(resolve(__dirname, 'data/content-translations.json'), 'utf8'),
  ) as Record<string, Record<string, string>>;
  await prisma.contentTranslation.createMany({
    data: Object.entries(translations).flatMap(([locale, table]) =>
      Object.entries(table).map(([source, text]) => ({ locale, source, text })),
    ),
    skipDuplicates: true,
  });
  console.log(`Content translations: ${await prisma.contentTranslation.count()}`);
}

/**
 * An admin account to review everything with, created only when ADMIN_EMAIL and
 * ADMIN_PASSWORD are set. The local Docker stack sets them; a real deployment should not, and
 * should promote a real account with `admin:grant` instead. Re-running resets the password to
 * the configured one, so a forgotten local password is one `stack:up` away.
 */
async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      role: 'ADMIN',
      emailVerified: true,
      profile: { create: { displayName: 'Admin', belt: 'BLACK' } },
    },
    update: { passwordHash, role: 'ADMIN', isActive: true },
  });
  console.log(`Seeded admin ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
