import { UnauthorizedException } from '@nestjs/common';
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import type { AppConfig } from '../common/config/config.schema';
import { OAuthVerifierService, sha256Hex } from './oauth-verifier.service';

const APPLE_ISSUER = 'https://appleid.apple.com';
const GOOGLE_ISSUER = 'https://accounts.google.com';
const BUNDLE_ID = 'app.bjjdrills.mobile';
const GOOGLE_WEB_CLIENT = 'web-client.apps.googleusercontent.com';
const RAW_NONCE = 'a-random-nonce-of-plenty-length';

/** The real service, reading keys we control instead of fetching Apple's and Google's. */
class TestVerifier extends OAuthVerifierService {
  constructor(config: Partial<AppConfig>, keys: JWTVerifyGetKey) {
    super({ APPLE_CLIENT_IDS: [], GOOGLE_CLIENT_IDS: [], ...config } as AppConfig);
    this.appleKeys = keys;
    this.googleKeys = keys;
  }
}

let keys: JWTVerifyGetKey;
let sign: (claims: JWTPayload, issuer: string, audience: string) => Promise<string>;
let otherKeySign: typeof sign;

beforeAll(async () => {
  const mine = await generateKeyPair('RS256');
  const theirs = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(mine.publicKey)), kid: 'k1', alg: 'RS256' };
  keys = createLocalJWKSet({ keys: [jwk] });

  const signer =
    (privateKey: Awaited<ReturnType<typeof generateKeyPair>>['privateKey']) =>
    (claims: JWTPayload, issuer: string, audience: string) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setIssuer(issuer)
        .setAudience(audience)
        .setSubject('provider-user-1')
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(privateKey);
  sign = signer(mine.privateKey);
  otherKeySign = signer(theirs.privateKey);
});

describe('Apple', () => {
  const apple = () => new TestVerifier({ APPLE_CLIENT_IDS: [BUNDLE_ID] }, keys);
  const appleToken = (claims: JWTPayload = {}) =>
    sign(
      { email: 'Ana@Example.com', email_verified: 'true', nonce: sha256Hex(RAW_NONCE), ...claims },
      APPLE_ISSUER,
      BUNDLE_ID,
    );

  it('accepts a token whose nonce is the hash of the one sent', async () => {
    const identity = await apple().verify('apple', await appleToken(), RAW_NONCE);
    expect(identity).toEqual({
      provider: 'apple',
      providerUserId: 'provider-user-1',
      email: 'ana@example.com',
      emailVerified: true,
      name: null,
      clientId: BUNDLE_ID,
    });
  });

  it('refuses a token replayed with a different nonce', async () => {
    await expect(
      apple().verify('apple', await appleToken(), 'some-other-nonce-entirely'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a request with no nonce at all', async () => {
    await expect(apple().verify('apple', await appleToken())).rejects.toThrow(/nonce/);
  });

  it('refuses a token that carries no nonce', async () => {
    const token = await appleToken({ nonce: undefined });
    await expect(apple().verify('apple', token, RAW_NONCE)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses the raw nonce echoed back unhashed', async () => {
    const token = await appleToken({ nonce: RAW_NONCE });
    await expect(apple().verify('apple', token, RAW_NONCE)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses a token issued to another app', async () => {
    const token = await sign({ nonce: sha256Hex(RAW_NONCE) }, APPLE_ISSUER, 'com.someone.else');
    await expect(apple().verify('apple', token, RAW_NONCE)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('accepts any audience in the list, so Expo Go can be allowed for testing', async () => {
    const verifier = new TestVerifier({ APPLE_CLIENT_IDS: [BUNDLE_ID, 'host.exp.Exponent'] }, keys);
    const token = await sign({ nonce: sha256Hex(RAW_NONCE) }, APPLE_ISSUER, 'host.exp.Exponent');
    await expect(verifier.verify('apple', token, RAW_NONCE)).resolves.toMatchObject({
      providerUserId: 'provider-user-1',
      clientId: 'host.exp.Exponent',
    });
  });

  it('refuses a token signed by a key Apple does not publish', async () => {
    const token = await otherKeySign({ nonce: sha256Hex(RAW_NONCE) }, APPLE_ISSUER, BUNDLE_ID);
    await expect(apple().verify('apple', token, RAW_NONCE)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('is off until a client id is configured', async () => {
    const verifier = new TestVerifier({}, keys);
    await expect(verifier.verify('apple', await appleToken(), RAW_NONCE)).rejects.toThrow(
      /not configured/,
    );
  });
});

describe('Google', () => {
  const google = () => new TestVerifier({ GOOGLE_CLIENT_IDS: [GOOGLE_WEB_CLIENT] }, keys);

  it('accepts a token for a configured client and reads the profile', async () => {
    const token = await sign(
      { email: 'Ana@Example.com', email_verified: true, name: 'Ana Souza' },
      GOOGLE_ISSUER,
      GOOGLE_WEB_CLIENT,
    );
    await expect(google().verify('google', token)).resolves.toEqual({
      provider: 'google',
      providerUserId: 'provider-user-1',
      email: 'ana@example.com',
      emailVerified: true,
      name: 'Ana Souza',
      clientId: GOOGLE_WEB_CLIENT,
    });
  });

  it('does not treat a missing email_verified as verified', async () => {
    const token = await sign({ email: 'ana@example.com' }, GOOGLE_ISSUER, GOOGLE_WEB_CLIENT);
    await expect(google().verify('google', token)).resolves.toMatchObject({
      emailVerified: false,
    });
  });

  it('refuses a token minted for someone else’s client id', async () => {
    const token = await sign({}, GOOGLE_ISSUER, 'another-app.apps.googleusercontent.com');
    await expect(google().verify('google', token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses an Apple-issued token sent as Google', async () => {
    const token = await sign({}, APPLE_ISSUER, GOOGLE_WEB_CLIENT);
    await expect(google().verify('google', token)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
