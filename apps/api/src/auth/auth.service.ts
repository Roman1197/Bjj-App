import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { AuthTokens, LoginInput, RegisterInput, SocialLoginInput } from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { OAuthVerifierService } from './oauth-verifier.service';
import { TokensService } from './tokens.service';

interface ClientContext {
  userAgent?: string;
  ip?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly oauth: OAuthVerifierService,
  ) {}

  async register(input: RegisterInput, ctx: ClientContext): Promise<AuthTokens> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      // Generic message: do not confirm which emails have accounts.
      throw new ConflictException('Could not create that account');
    }

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await this.tokens.hashPassword(input.password),
        profile: {
          create: {
            displayName: input.displayName,
            belt: input.belt,
            timezone: input.timezone,
          },
        },
      },
      select: { id: true, role: true },
    });

    return this.tokens.issue(user, ctx);
  }

  async login(input: LoginInput, ctx: ClientContext): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, role: true, passwordHash: true, isActive: true },
    });

    const passwordOk = await this.tokens.verifyPassword(user?.passwordHash ?? null, input.password);
    if (!user || !user.isActive || !passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.tokens.issue(user, ctx);
  }

  /**
   * Social sign-in. Links to an existing account when the provider asserts a *verified* email —
   * linking on an unverified email would let anyone with that provider hijack the account.
   */
  async socialLogin(input: SocialLoginInput, ctx: ClientContext): Promise<AuthTokens> {
    const identity = await this.oauth.verify(input.provider, input.idToken);

    const linked = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider: identity.provider,
          providerUserId: identity.providerUserId,
        },
      },
      select: { user: { select: { id: true, role: true, isActive: true } } },
    });

    if (linked) {
      if (!linked.user.isActive) throw new UnauthorizedException('Account disabled');
      return this.tokens.issue(linked.user, ctx);
    }

    const existingByEmail =
      identity.email && identity.emailVerified
        ? await this.prisma.user.findUnique({
            where: { email: identity.email },
            select: { id: true, role: true, isActive: true },
          })
        : null;

    if (existingByEmail) {
      if (!existingByEmail.isActive) throw new UnauthorizedException('Account disabled');
      await this.prisma.oAuthAccount.create({
        data: {
          userId: existingByEmail.id,
          provider: identity.provider,
          providerUserId: identity.providerUserId,
        },
      });
      return this.tokens.issue(existingByEmail, ctx);
    }

    // Apple's "hide my email" and repeat authorizations give us no email — synthesize a
    // stable placeholder so the unique constraint holds; the user can set a real one later.
    const email = identity.email ?? `${identity.provider}_${identity.providerUserId}@users.noreply.bjj.app`;

    const created = await this.prisma.user.create({
      data: {
        email,
        emailVerified: identity.emailVerified,
        oauthAccounts: {
          create: { provider: identity.provider, providerUserId: identity.providerUserId },
        },
        profile: {
          create: { displayName: input.displayName ?? identity.name ?? 'New grappler' },
        },
      },
      select: { id: true, role: true },
    });

    this.logger.log(`Created account via ${identity.provider}: ${created.id}`);
    return this.tokens.issue(created, ctx);
  }

  refresh(refreshToken: string, ctx: ClientContext): Promise<AuthTokens> {
    return this.tokens.rotate(refreshToken, ctx);
  }

  async logout(userId: string): Promise<void> {
    await this.tokens.revokeAll(userId);
  }
}
