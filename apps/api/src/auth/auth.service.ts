import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type {
  AuthTokens,
  LoginInput,
  PlatformRole,
  RegisterInput,
  SocialLoginInput,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { AppleTokensService } from './apple-tokens.service';
import { OAuthVerifierService, type VerifiedSocialIdentity } from './oauth-verifier.service';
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
    private readonly appleTokens: AppleTokensService,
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
    const identity = await this.oauth.verify(input.provider, input.idToken, input.nonce);
    const user = await this.findOrCreateSocialUser(identity, input.displayName);
    if (identity.provider === 'apple' && input.authorizationCode) {
      await this.keepAppleGrant(identity, input.authorizationCode);
    }
    return this.tokens.issue(user, ctx);
  }

  private async findOrCreateSocialUser(
    identity: VerifiedSocialIdentity,
    displayName: string | undefined,
  ): Promise<{ id: string; role: PlatformRole }> {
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
      return linked.user;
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
      return existingByEmail;
    }

    // Only a verified address is ours to claim, and a verified one that was taken has already
    // linked above. An unverified one could squat someone else's email, or collide with an
    // existing account on the unique constraint — so it gets a stable placeholder instead, as
    // does Apple's no-email case. The user can set a real address later.
    const placeholder = `${identity.provider}_${identity.providerUserId}@users.noreply.bjj.app`;
    const email = identity.email && identity.emailVerified ? identity.email : placeholder;

    const created = await this.prisma.user.create({
      data: {
        email,
        emailVerified: email !== placeholder,
        oauthAccounts: {
          create: { provider: identity.provider, providerUserId: identity.providerUserId },
        },
        profile: {
          create: { displayName: displayName ?? clampName(identity.name) ?? 'New grappler' },
        },
      },
      select: { id: true, role: true },
    });

    this.logger.log(`Created account via ${identity.provider}: ${created.id}`);
    return created;
  }

  /**
   * Redeems Apple's one-time code for a refresh token, so deleting the account can revoke this
   * sign-in. Every sign-in brings a fresh code and replaces the stored grant; a failed exchange
   * leaves the previous one in place, and never fails the sign-in itself.
   */
  private async keepAppleGrant(identity: VerifiedSocialIdentity, code: string): Promise<void> {
    const grant = await this.appleTokens.exchangeCode({
      code,
      clientId: identity.clientId,
      providerUserId: identity.providerUserId,
    });
    if (!grant) return;
    await this.prisma.oAuthAccount.update({
      where: {
        provider_providerUserId: { provider: 'apple', providerUserId: identity.providerUserId },
      },
      data: { refreshToken: grant.refreshToken, clientId: grant.clientId },
    });
  }

  refresh(refreshToken: string, ctx: ClientContext): Promise<AuthTokens> {
    return this.tokens.rotate(refreshToken, ctx);
  }

  async logout(userId: string): Promise<void> {
    await this.tokens.revokeAll(userId);
  }
}

/** Provider names are free text: fit them to the same 2–60 characters the API accepts. */
function clampName(name: string | null): string | null {
  const trimmed = name?.trim().slice(0, 60).trim() ?? '';
  return trimmed.length >= 2 ? trimmed : null;
}
