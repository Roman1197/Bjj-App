/**
 * Imports docs/curriculum into the Technique table. Idempotent: run it after any change to a
 * batch file.
 *
 *   pnpm --filter @bjj/api curriculum:import                  # write everything as DRAFT
 *   pnpm --filter @bjj/api curriculum:import --dry-run        # show what would change
 *   pnpm --filter @bjj/api curriculum:import --publish        # publish every belt
 *   pnpm --filter @bjj/api curriculum:import --publish=white,blue
 *
 * New techniques are DRAFT, and so invisible in the app, until a --publish run promotes them.
 * The curriculum README recommends review by a qualified instructor before brown and black
 * belt material goes live, which is why publishing can be done belt by belt.
 *
 * Needs the seed's positions in the database first (pnpm --filter @bjj/api seed). Reads the
 * batches from docs/curriculum, or from CURRICULUM_DIR if set.
 */
import 'dotenv/config';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { importCurriculum, type Plan } from './curriculum/import';
import { BELTS, type CurriculumBelt, CurriculumError, readCurriculum } from './curriculum/parse';

function parseArgs(argv: string[]) {
  let dryRun = false;
  let publish = new Set<CurriculumBelt>();
  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--dry-run') dryRun = true;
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
        `Unknown argument: ${arg}\nUsage: import-curriculum [--dry-run] [--publish[=white,blue,...]]`,
      );
  }
  return { dryRun, publish };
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
    `  published   ${published} ${verb}${publish.size ? `  (${[...publish].join(', ')})` : '  (pass --publish to make techniques visible)'}`,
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

  const prisma = new PrismaClient();
  try {
    const report = await importCurriculum(prisma, records, { dryRun, publish });
    summarize(report.plans, report.orphaned, dryRun, publish);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof CurriculumError || error instanceof Error ? error.message : error);
  process.exit(1);
});
