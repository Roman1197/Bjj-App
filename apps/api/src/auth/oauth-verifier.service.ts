import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';

export interface VerifiedSocialIdentity {
  provider: 'apple' | 'google';
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/**
 * Verifies a provider ID token's *signature, issuer and audience* server-side.
 * A client-decoded profile is worthless — anyone can craft one.
 */
@Injectable()
export class OAuthVerifierService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async verify(provider: 'apple' | 'google', idToken: string): Promise<VerifiedSocialIdentity> {
    return provider === 'apple' ? this.verifyApple(idToken) : this.verifyGoogle(idToken);
  }

  private async verifyApple(idToken: string): Promise<VerifiedSocialIdentity> {
    if (!this.config.APPLE_CLIENT_ID) {
      throw new UnauthorizedException('Apple sign-in is not configured');
    }
    const { payload } = await jwtVerify(idToken, APPLE_JWKS, {
      issuer: 'https://appleid.apple.com',
      audience: this.config.APPLE_CLIENT_ID,
    }).catch(() => {
      throw new UnauthorizedException('Invalid Apple identity token');
    });

    return {
      provider: 'apple',
      providerUserId: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : null,
      // Apple sends this as a string or boolean depending on the flow.
      emailVerified: payload.email_verified === true || payload.email_verified === 'true',
      name: null, // Apple only ever sends the name on the very first authorization
    };
  }

  private async verifyGoogle(idToken: string): Promise<VerifiedSocialIdentity> {
    if (this.config.GOOGLE_CLIENT_IDS.length === 0) {
      throw new UnauthorizedException('Google sign-in is not configured');
    }
    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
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
    };
  }
}
