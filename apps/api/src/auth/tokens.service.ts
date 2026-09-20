import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import type { AuthTokens, PlatformRole } from '@bjj/shared';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { PrismaService } from '../common/prisma/prisma.service';

/** Argon2id parameters — OWASP-recommended floor for interactive logins. */
const ARGON2_OPTS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

interface IssueContext {
  userAgent?: string;
  ip?: string;
  /** reuse the family when rotating so a stolen-token replay revokes the whole chain */
  familyId?: string;
}

@Injectable()
export class TokensService {
  private decoyHashPromise: Promise<string> | null = null;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  hashPassword(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTS);
  }

  /**
   * Verifies against a REAL decoy hash when the account has none (social-only, or no such
   * user), so an unknown email costs the same Argon2 work as a wrong password. A hand-written
   * fake hash made this pointless: argon2.verify rejected it as malformed in microseconds,
   * leaving exactly the timing difference the decoy exists to hide.
   */
  async verifyPassword(hash: string | null, password: string): Promise<boolean> {
    const target = hash ?? (await this.decoyHash());
    try {
      const ok = await argon2.verify(target, password);
      return hash !== null && ok;
    } catch {
      return false;
    }
  }

  /** Hashed once per process from random bytes, so nothing can ever match it. */
  private decoyHash(): Promise<string> {
    this.decoyHashPromise ??= argon2.hash(randomBytes(32).toString('hex'), ARGON2_OPTS);
    return this.decoyHashPromise;
  }

  async issue(
    user: { id: string; role: PlatformRole },
    ctx: IssueContext = {},
  ): Promise<AuthTokens> {
    const jti = randomUUID();
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role, jti },
      { expiresIn: this.config.ACCESS_TOKEN_TTL_SECONDS },
    );

    const refreshToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(
      Date.now() + this.config.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: await this.hashRefreshToken(refreshToken),
        familyId: ctx.familyId ?? randomUUID(),
        expiresAt,
        userAgent: ctx.userAgent?.slice(0, 300),
        ip: ctx.ip,
      },
    });

    return { accessToken, refreshToken, expiresIn: this.config.ACCESS_TOKEN_TTL_SECONDS };
  }

  /**
   * Single-use rotation with theft detection: presenting an already-consumed token revokes
   * every live token in its family, forcing a re-login on both the thief and the victim.
   */
  async rotate(presentedToken: string, ctx: IssueContext = {}): Promise<AuthTokens> {
    const tokenHash = await this.hashRefreshToken(presentedToken);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, role: true, isActive: true } } },
    });

    if (!record || !record.user.isActive) throw new UnauthorizedException('Invalid refresh token');

    if (record.consumedAt || record.revokedAt) {
      await this.revokeFamily(record.userId, record.familyId);
      throw new UnauthorizedException('Refresh token already used — session revoked');
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    return this.issue(record.user, { ...ctx, familyId: record.familyId });
  }

  async revokeFamily(userId: string, familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Deterministic keyed hash (not Argon2) because refresh tokens are looked up by hash.
   * They are 256 bits of CSPRNG output, so there is nothing to brute-force.
   */
  private async hashRefreshToken(token: string): Promise<string> {
    const { createHmac } = await import('node:crypto');
    return createHmac('sha256', this.config.JWT_SECRET).update(token).digest('base64url');
  }
}
