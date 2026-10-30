import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';

export interface VerifiedSocialIdentity {
  provider: 'apple' | 'google';
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  /** The app the token was issued to — its `aud`. One of the configured client ids. */
  clientId: string;
}

/**
 * The audience Apple stamps on tokens issued inside Expo Go. Every Expo Go project shares it,
 * so accepting it means any of them can mint a token this API takes. Development only.
 */
export const EXPO_GO_BUNDLE_ID = 'host.exp.Exponent';

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/**
 * Verifies a provider ID token's *signature, issuer and audience* server-side.
 * A client-decoded profile is worthless — anyone can craft one.
 */
@Injectable()
export class OAuthVerifierService {
  private readonly logger = new Logger(OAuthVerifierService.name);

  /** Overridden in tests with a local key set; production always fetches the provider's. */
  protected appleKeys: JWTVerifyGetKey = APPLE_JWKS;
  protected googleKeys: JWTVerifyGetKey = GOOGLE_JWKS;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    if (config.APPLE_CLIENT_IDS.includes(EXPO_GO_BUNDLE_ID)) {
      this.logger.warn(
        `APPLE_CLIENT_IDS includes ${EXPO_GO_BUNDLE_ID}: any Expo Go project can sign in here. ` +
          'Remove it before this API holds real accounts.',
      );
    }
  }

  async verify(
    provider: 'apple' | 'google',
    idToken: string,
    nonce?: string,
  ): Promise<VerifiedSocialIdentity> {
    return provider === 'apple' ? this.verifyApple(idToken, nonce) : this.verifyGoogle(idToken);
  }

  private async verifyApple(idToken: string, nonce?: string): Promise<VerifiedSocialIdentity> {
    if (this.config.APPLE_CLIENT_IDS.length === 0) {
      throw new UnauthorizedException('Apple sign-in is not configured');
    }
    // Required, not optional: without it a token captured from any other sign-in to this app
    // is a reusable password for that account until it expires.
    if (!nonce) throw new UnauthorizedException('Apple sign-in needs a nonce');

    const { payload } = await jwtVerify(idToken, this.appleKeys, {
      issuer: 'https://appleid.apple.com',
      audience: this.config.APPLE_CLIENT_IDS,
    }).catch(() => {
      throw new UnauthorizedException('Invalid Apple identity token');
    });

    if (typeof payload.nonce !== 'string' || !sameText(payload.nonce, sha256Hex(nonce))) {
      throw new UnauthorizedException('Invalid Apple identity token');
    }

    return {
      provider: 'apple',
      providerUserId: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : null,
      // Apple sends this as a string or boolean depending on the flow.
      emailVerified: payload.email_verified === true || payload.email_verified === 'true',
      name: null, // Apple puts the name in the app's credential, never in the token
      clientId: audienceOf(payload.aud),
    };
  }

  private async verifyGoogle(idToken: string): Promise<VerifiedSocialIdentity> {
    if (this.config.GOOGLE_CLIENT_IDS.length === 0) {
      throw new UnauthorizedException('Google sign-in is not configured');
    }
    const { payload } = await jwtVerify(idToken, this.googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: this.config.GOOGLE_CLIENT_IDS,
    }).catch(() => {
      throw new UnauthorizedException('Invalid Google identity token');
    });

    return {
      provider: 'google',
      providerUserId: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : null,
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name : null,
      clientId: audienceOf(payload.aud),
    };
  }
}

/** What the app passes to Apple, and so what Apple echoes back in the token's `nonce` claim. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** jwtVerify has already checked it is one of ours; Apple and Google both send one string. */
function audienceOf(aud: string | string[] | undefined): string {
  return (Array.isArray(aud) ? aud[0] : aud) ?? '';
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
