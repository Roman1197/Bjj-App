/**
 * Imports docs/curriculum into the Technique table, and docs/curriculum/drills into the
 * TrainingDrill table. Idempotent: run it after any change to a
 * batch file.
 *
 *   pnpm --filter @bjj/api curriculum:import                  # write and publish every belt
 *   pnpm --filter @bjj/api curriculum:import --dry-run        # show what would change
 *   pnpm --filter @bjj/api curriculum:import --publish=white,blue   # publish only these belts
 *   pnpm --filter @bjj/api curriculum:import --draft          # write everything, publish nothing
 *
 * Every belt is published by default. Publishing only promotes DRAFT techniques, so a technique
 * someone has archived or put back into review stays as it is. --publish=<belts> and --draft
 * leave the rest as DRAFT, invisible in the app, for when material should be reviewed first.
 *
 * Needs the seed's positions in the database first (pnpm --filter @bjj/api seed). Reads the
 * batches from docs/curriculum, or from CURRICULUM_DIR if set.
 */
import 'dotenv/config';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { importExercises, readExercises } from './curriculum/drills';
import { importCurriculum, type Plan } from './curriculum/import';
import { BELTS, type CurriculumBelt, CurriculumError, readCurriculum } from './curriculum/parse';

function parseArgs(argv: string[]) {
  let dryRun = false;
  let publish: Set<CurriculumBelt> | null = null;
  let draft = false;
  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--dry-run') dryRun = true;
    else if (arg === '--draft') draft = true;
    else if (arg === '--publish') publish = new Set(BELTS);
    else if (arg.startsWith('--publish=')) {
      const belts = arg
        .slice('--publish='.length)
        .split(',')
        .map((b) => b.trim().toLowerCase());
      const unknown = belts.filter((b) => !(BELTS as readonly string[]).includes(b));
      if (unknown.length > 0)
        throw new Error(`Unknown belt(s): ${unknown.join(', ')}. Use: ${BELTS.join(', ')}`);
      publish = new Set(belts as CurriculumBelt[]);
    } else
      throw new Error(
        `Unknown argument: ${arg}\nUsage: import-curriculum [--dry-run] [--publish=white,blue,... | --draft]`,
      );
  }
  if (draft && publish)
    throw new Error('--draft publishes nothing; it cannot be combined with --publish');
  return { dryRun, publish: draft ? new Set<CurriculumBelt>() : (publish ?? new Set(BELTS)) };
}

function summarize(
  plans: Plan[],
  orphaned: string[],
  dryRun: boolean,
  publish: Set<CurriculumBelt>,
): void {
  const count = (action: Plan['action']) => plans.filter((p) => p.action === action).length;
  const published = plans.filter((p) => p.publish).length;
  const verb = dryRun ? 'would be' : '';

  console.log(
    `\nCurriculum: ${plans.length} techniques${dryRun ? ' (dry run: nothing written)' : ''}`,
  );
  console.log(`  created     ${count('create')} ${verb}`);
  console.log(`  updated     ${count('update')} ${verb}`);
  console.log(
    `  filled in   ${count('fill')} ${verb}  (rows the curriculum doesn't own; empty fields only)`,
  );
  console.log(`  unchanged   ${count('unchanged')}`);
  console.log(
    `  published   ${published} ${verb}${publish.size ? `  (${[...publish].join(', ')})` : '  (--draft: new techniques stay invisible in the app)'}`,
  );

  const kept = plans.filter((p) => p.kept.length > 0);
  if (kept.length > 0) {
    console.log('\nKept as the database has them (rows the curriculum does not own):');
    for (const plan of kept) {
      console.log(`  ${plan.slug}`);
      for (const k of plan.kept)
        console.log(`    ${k.field}: database "${k.database}", curriculum "${k.curriculum}"`);
    }
  }
  if (orphaned.length > 0) {
    console.log(
      `\nIn the database from an earlier import but no longer in any batch (not deleted): ${orphaned.join(', ')}`,
    );
  }
}

async function main(): Promise<void> {
  const { dryRun, publish } = parseArgs(process.argv.slice(2));
  const dir = process.env.CURRICULUM_DIR ?? resolve(__dirname, '../../../docs/curriculum');
  const records = readCurriculum(dir);
  const exercises = readExercises(resolve(dir, 'drills'));

  const prisma = new PrismaClient();
  try {
    const report = await importCurriculum(prisma, records, { dryRun, publish });
    summarize(report.plans, report.orphaned, dryRun, publish);

    // Warm-ups, mobility and drills (docs/curriculum/drills). --draft keeps new ones hidden too.
    const drills = await importExercises(prisma, exercises, { dryRun, draft: publish.size === 0 });
    console.log(
      `\nExercises: ${exercises.length} (${drills.created} new, ${drills.updated} updated)${dryRun ? ' (dry run: nothing written)' : ''}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof CurriculumError || error instanceof Error ? error.message : error);
  process.exit(1);
});
