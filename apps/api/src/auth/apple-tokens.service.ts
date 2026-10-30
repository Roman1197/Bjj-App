import { Inject, Injectable, Logger } from '@nestjs/common';
import { decodeJwt, importPKCS8, SignJWT } from 'jose';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { EXPO_GO_BUNDLE_ID } from './oauth-verifier.service';

const APPLE = 'https://appleid.apple.com';
/** Apple's calls are best-effort extras on sign-in and deletion; neither may hang on them. */
const TIMEOUT_MS = 5_000;

export interface AppleRefreshGrant {
  refreshToken: string;
  /** The app the token belongs to. Apple only revokes it for that same client id. */
  clientId: string;
}

/**
 * Holds on to an Apple sign-in so it can be undone.
 *
 * App Review requires an app that offers Sign in with Apple to revoke the user's Apple tokens
 * when they delete their account. Revoking needs a token Apple issued to *us*, and the identity
 * token the app sends is not one: so at sign-in the app also sends its one-time authorization
 * code, which this exchanges for a refresh token to keep. At deletion, that token is revoked.
 *
 * Both calls authenticate with a client secret signed by the team's Sign in with Apple key. The
 * stored refresh token is useless without that key, which lives only in the environment.
 */
@Injectable()
export class AppleTokensService {
  private readonly logger = new Logger(AppleTokensService.name);

  /** Overridden in tests; production talks to Apple. */
  protected fetch: typeof fetch = (input, init) => fetch(input, init);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get isConfigured(): boolean {
    const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY_PEM } = this.config;
    return Boolean(APPLE_TEAM_ID && APPLE_KEY_ID && APPLE_PRIVATE_KEY_PEM);
  }

  /**
   * Trades the app's authorization code for a refresh token. Null when it cannot — sign-in has
   * already succeeded on the identity token by then, so a failure here costs only the ability to
   * revoke later, and is logged rather than thrown.
   */
  async exchangeCode(input: {
    code: string;
    clientId: string;
    providerUserId: string;
  }): Promise<AppleRefreshGrant | null> {
    if (!this.isConfigured) return null;
    // Expo Go's tokens belong to Expo's app, not ours; our key cannot redeem its codes.
    if (input.clientId === EXPO_GO_BUNDLE_ID) return null;

    try {
      const response = await this.post('/auth/token', {
        client_id: input.clientId,
        client_secret: await this.clientSecret(input.clientId),
        code: input.code,
        grant_type: 'authorization_code',
      });
      if (!response.ok) {
        this.logger.warn(
          `Apple code exchange refused: ${response.status} ${await errorOf(response)}`,
        );
        return null;
      }

      const body = (await response.json()) as { refresh_token?: unknown; id_token?: unknown };
      if (typeof body.refresh_token !== 'string') return null;
      // The code must belong to the person whose identity token signed them in, or this would
      // file someone else's grant under their account — and revoke it when they leave.
      // Straight from Apple over TLS, so reading the claim without re-verifying is sound.
      const sub = typeof body.id_token === 'string' ? decodeJwt(body.id_token).sub : undefined;
      if (sub !== input.providerUserId) {
        this.logger.warn('Apple code exchange returned a different user; discarded');
        return null;
      }
      return { refreshToken: body.refresh_token, clientId: input.clientId };
    } catch (e) {
      this.logger.warn(`Apple code exchange failed: ${(e as Error).message}`);
      return null;
    }
  }

  /** Revokes the grant, which also removes the app from the user's Apple ID. True on success. */
  async revoke(grant: AppleRefreshGrant): Promise<boolean> {
    if (!this.isConfigured) return false;
    try {
      const response = await this.post('/auth/revoke', {
        client_id: grant.clientId,
        client_secret: await this.clientSecret(grant.clientId),
        token: grant.refreshToken,
        token_type_hint: 'refresh_token',
      });
      if (!response.ok) {
        this.logger.warn(`Apple revoke refused: ${response.status} ${await errorOf(response)}`);
      }
      return response.ok;
    } catch (e) {
      this.logger.warn(`Apple revoke failed: ${(e as Error).message}`);
      return false;
    }
  }

  /** Apple's client secret: a short-lived ES256 JWT, signed with the team's key, per client id. */
  private async clientSecret(clientId: string): Promise<string> {
    const pem = this.config.APPLE_PRIVATE_KEY_PEM!.replace(/\\n/g, '\n');
    const key = await importPKCS8(pem, 'ES256');
    return new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: this.config.APPLE_KEY_ID! })
      .setIssuer(this.config.APPLE_TEAM_ID!)
      .setSubject(clientId)
      .setAudience(APPLE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(key);
  }

  private post(path: string, form: Record<string, string>): Promise<Response> {
    return this.fetch(`${APPLE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(form).toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
}

/** Apple's error body is `{ "error": "invalid_grant" }`; never echo anything else into logs. */
async function errorOf(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
  return typeof body?.error === 'string' ? body.error : '';
}
