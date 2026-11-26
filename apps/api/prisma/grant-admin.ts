/**
 * Makes an existing account a platform admin, or takes it back:
 *
 *   pnpm --filter @bjj/api admin:grant you@example.com
 *   pnpm --filter @bjj/api admin:grant you@example.com --revoke
 *
 * Admins see every technique and program (ELITE, early access included) and can open the coach
 * tools of every academy. Each grant or revoke is written to the audit log. The account signs in
 * again, or waits out its 15-minute access token, before the new role applies.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email || (flag && flag !== '--revoke')) {
    console.error('Usage: admin:grant <email> [--revoke]');
    process.exit(2);
  }
  const revoke = flag === '--revoke';
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, role: true },
    });
    if (!user) {
      console.error(`No account for ${email}. Register it in the app first.`);
      process.exit(1);
    }
    const role = revoke ? 'USER' : 'ADMIN';
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { role } }),
      prisma.auditLog.create({
        data: { action: revoke ? 'admin.revoke' : 'admin.grant', subject: `user:${user.id}` },
      }),
    ]);
    console.log(`${email} is now ${role === 'ADMIN' ? 'an admin' : 'a regular user'}.`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
