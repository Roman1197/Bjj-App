import { exportPKCS8, generateKeyPair, jwtVerify, SignJWT, type KeyLike } from 'jose';
import type { AppConfig } from '../common/config/config.schema';
import { AppleTokensService, type AppleRefreshGrant } from './apple-tokens.service';

const BUNDLE_ID = 'app.bjjdrills.mobile';
const APPLE_USER = 'apple-user-1';

interface Call {
  url: string;
  form: Record<string, string>;
}

/** The real service, posting to a fake Apple that records each request. */
class TestAppleTokens extends AppleTokensService {
  readonly calls: Call[] = [];

  /** The one request a test expects to have been made. */
  get call(): Call {
    expect(this.calls).toHaveLength(1);
    return this.calls[0]!;
  }

  constructor(config: Partial<AppConfig>, reply: (call: Call) => Response | Promise<Response>) {
    super(config as AppConfig);
    this.fetch = async (input, init) => {
      const call = {
        url: String(input),
        form: Object.fromEntries(new URLSearchParams(String(init?.body))),
      };
      this.calls.push(call);
      return reply(call);
    };
  }
}

let publicKey: KeyLike;
let configured: Partial<AppConfig>;

beforeAll(async () => {
  const pair = await generateKeyPair('ES256', { extractable: true });
  publicKey = pair.publicKey as KeyLike;
  configured = {
    APPLE_TEAM_ID: 'TEAM123456',
    APPLE_KEY_ID: 'KEY1234567',
    // As it arrives from an env file: one line, newlines escaped.
    APPLE_PRIVATE_KEY_PEM: (await exportPKCS8(pair.privateKey)).replace(/\n/g, '\\n'),
  };
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** What Apple's token endpoint returns; its id_token names whose code was redeemed. */
async function tokenReply(sub = APPLE_USER) {
  const idToken = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .sign(new TextEncoder().encode('apple-signs-this-with-its-own-key'));
  return json({ access_token: 'a', refresh_token: 'apple-refresh', id_token: idToken });
}

const exchange = (service: AppleTokensService, clientId = BUNDLE_ID) =>
  service.exchangeCode({ code: 'one-time-code', clientId, providerUserId: APPLE_USER });

describe('exchanging the sign-in code', () => {
  it('redeems it for a refresh token, with a client secret Apple will accept', async () => {
    const service = new TestAppleTokens(configured, () => tokenReply());

    await expect(exchange(service)).resolves.toEqual({
      refreshToken: 'apple-refresh',
      clientId: BUNDLE_ID,
    });

    const { call } = service;
    expect(call.url).toBe('https://appleid.apple.com/auth/token');
    expect(call.form).toMatchObject({
      client_id: BUNDLE_ID,
      code: 'one-time-code',
      grant_type: 'authorization_code',
    });

    // Apple's spec for the secret: ES256 with our key id, from our team, for this app.
    const { payload, protectedHeader } = await jwtVerify(call.form.client_secret!, publicKey, {
      issuer: 'TEAM123456',
      audience: 'https://appleid.apple.com',
      subject: BUNDLE_ID,
    });
    expect(protectedHeader).toMatchObject({ alg: 'ES256', kid: 'KEY1234567' });
    expect(payload.exp! - payload.iat!).toBeLessThanOrEqual(15_777_000); // Apple's 6-month cap
  });

  it('keeps nothing when the code belongs to a different Apple user', async () => {
    const service = new TestAppleTokens(configured, () => tokenReply('someone-else'));
    await expect(exchange(service)).resolves.toBeNull();
  });

  it('keeps nothing, without throwing, when Apple refuses the code', async () => {
    const service = new TestAppleTokens(configured, () => json({ error: 'invalid_grant' }, 400));
    await expect(exchange(service)).resolves.toBeNull();
  });

  it('keeps nothing, without throwing, when Apple cannot be reached', async () => {
    const service = new TestAppleTokens(configured, () => {
      throw new TypeError('fetch failed');
    });
    await expect(exchange(service)).resolves.toBeNull();
  });

  it('does not try to redeem an Expo Go code, which belongs to Expo’s app', async () => {
    const service = new TestAppleTokens(configured, () => tokenReply());
    await expect(exchange(service, 'host.exp.Exponent')).resolves.toBeNull();
    expect(service.calls).toHaveLength(0);
  });

  it('does nothing until the key is configured', async () => {
    const service = new TestAppleTokens({}, () => tokenReply());
    expect(service.isConfigured).toBe(false);
    await expect(exchange(service)).resolves.toBeNull();
    expect(service.calls).toHaveLength(0);
  });
});

describe('revoking', () => {
  const grant: AppleRefreshGrant = { refreshToken: 'apple-refresh', clientId: BUNDLE_ID };

  it('posts the refresh token to Apple for the app it was issued to', async () => {
    const service = new TestAppleTokens(configured, () => new Response(null, { status: 200 }));

    await expect(service.revoke(grant)).resolves.toBe(true);

    const { call } = service;
    expect(call.url).toBe('https://appleid.apple.com/auth/revoke');
    expect(call.form).toMatchObject({
      client_id: BUNDLE_ID,
      token: 'apple-refresh',
      token_type_hint: 'refresh_token',
    });
    await expect(
      jwtVerify(call.form.client_secret!, publicKey, { subject: BUNDLE_ID }),
    ).resolves.toBeDefined();
  });

  it('reports a refusal rather than throwing, so the deletion still goes ahead', async () => {
    const service = new TestAppleTokens(configured, () => json({ error: 'invalid_client' }, 400));
    await expect(service.revoke(grant)).resolves.toBe(false);
  });

  it('reports an outage rather than throwing', async () => {
    const service = new TestAppleTokens(configured, () => {
      throw new TypeError('fetch failed');
    });
    await expect(service.revoke(grant)).resolves.toBe(false);
  });
});
