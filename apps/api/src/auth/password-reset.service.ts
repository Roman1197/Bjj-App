import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { AuthTokens, EmailLocale, ForgotPasswordInput, ResetPasswordInput } from '@bjj/shared';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { MailService } from '../common/mail/mail.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { TokensService } from './tokens.service';

const CODE_TTL_MINUTES = 30;
const MAX_ATTEMPTS = 5;
/** Codes a single account can be sent per hour, however many addresses ask. */
const MAX_CODES_PER_HOUR = 3;

const WRONG_CODE = 'That code is wrong or has expired. Ask for a new one.';

/** A six-digit code, any of the million equally likely. */
export function newCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

/**
 * Keyed with the server's secret and the user's id, so a leaked table row is useless on its
 * own and one code cannot be checked against another account's row.
 */
export function hashCode(secret: string, userId: string, code: string): string {
  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex');
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, 'hex');
  const y = Buffer.from(b, 'hex');
  return x.length === y.length && timingSafeEqual(x, y);
}

const EMAIL: Record<EmailLocale, (code: string) => { subject: string; text: string }> = {
  en: (code) => ({
    subject: `${code} is your BJJ Drills code`,
    text: `Your code to set a new password is ${code}.\n\nIt works for ${CODE_TTL_MINUTES} minutes. If you did not ask for it, ignore this email: your password stays as it is.`,
  }),
  pt: (code) => ({
    subject: `${code} é o seu código do BJJ Drills`,
    text: `Seu código para criar uma nova senha é ${code}.\n\nEle vale por ${CODE_TTL_MINUTES} minutos. Se você não pediu, ignore este e-mail: sua senha continua a mesma.`,
  }),
  es: (code) => ({
    subject: `${code} es tu código de BJJ Drills`,
    text: `Tu código para crear una nueva contraseña es ${code}.\n\nSirve durante ${CODE_TTL_MINUTES} minutos. Si no lo pediste, ignora este correo: tu contraseña sigue igual.`,
  }),
  ru: (code) => ({
    subject: `${code} — ваш код BJJ Drills`,
    text: `Ваш код для нового пароля: ${code}.\n\nОн действует ${CODE_TTL_MINUTES} минут. Если вы его не запрашивали, просто проигнорируйте это письмо: пароль останется прежним.`,
  }),
  he: (code) => ({
    subject: `${code} הוא הקוד שלך ב־BJJ Drills`,
    text: `הקוד שלך לסיסמה חדשה הוא ${code}.\n\nהוא תקף ל־${CODE_TTL_MINUTES} דקות. אם לא ביקשת אותו, אפשר להתעלם מהמייל: הסיסמה שלך נשארת כמו שהיא.`,
  }),
};

export function resetEmail(locale: EmailLocale, code: string): { subject: string; text: string } {
  return EMAIL[locale](code);
}

/**
 * Forgotten passwords: a six-digit code by email, then a new password. The code lasts 30
 * minutes, works once, and five wrong tries end it, so guessing has five chances in a million.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Always succeeds from the caller's side: whether the address has an account is not said. */
  async forgot(input: ForgotPasswordInput): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, isActive: true },
    });
    if (!user || !user.isActive) return;

    const recent = await this.prisma.passwordReset.count({
      where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
    });
    if (recent >= MAX_CODES_PER_HOUR) return;

    const code = newCode();
    // One live code at a time: asking again replaces the one before.
    await this.prisma.$transaction([
      this.prisma.passwordReset.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordReset.create({
        data: {
          userId: user.id,
          codeHash: hashCode(this.config.JWT_SECRET, user.id, code),
          expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000),
        },
      }),
    ]);
    try {
      await this.mail.send({ to: input.email, ...resetEmail(input.locale, code) });
    } catch (error) {
      // Saying so would tell the caller the address has an account; the user can ask again.
      this.logger.error(`Could not send the reset email: ${(error as Error).message}`);
    }
  }

  /** Sets the new password, ends every other session, and signs this one in. */
  async reset(
    input: ResetPasswordInput,
    ctx: { userAgent?: string; ip?: string },
  ): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, role: true, isActive: true },
    });
    const pending = user
      ? await this.prisma.passwordReset.findFirst({
          where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: 'desc' },
        })
      : null;
    if (!user || !user.isActive || !pending) throw new BadRequestException(WRONG_CODE);

    if (!sameHash(pending.codeHash, hashCode(this.config.JWT_SECRET, user.id, input.code))) {
      const attempts = pending.attempts + 1;
      await this.prisma.passwordReset.update({
        where: { id: pending.id },
        data: { attempts, ...(attempts >= MAX_ATTEMPTS ? { usedAt: new Date() } : {}) },
      });
      throw new BadRequestException(WRONG_CODE);
    }

    const passwordHash = await this.tokens.hashPassword(input.password);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash, lastLoginAt: now } }),
      this.prisma.passwordReset.update({ where: { id: pending.id }, data: { usedAt: now } }),
      // Whoever knew the old password is signed out everywhere.
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'auth.password_reset',
          subject: `user:${user.id}`,
          ip: ctx.ip,
        },
      }),
    ]);
    return this.tokens.issue(user, ctx);
  }
}
