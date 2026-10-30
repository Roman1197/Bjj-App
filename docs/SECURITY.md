# Security Baseline

## Authentication

- **Access token**: JWT, 15 min TTL, `sub`, `roles`, `jti`. Sent as `Authorization: Bearer`.
  Carries **no entitlement claim** — entitlements are resolved server-side per request
  (cached 60s in Redis), so a purchase or refund takes effect in under a minute.
- **Refresh token**: opaque 256-bit random, **hashed with Argon2id** before storage, 60-day
  TTL, **single use with rotation**. Reuse of a consumed token revokes the whole family and
  forces re-login (detects theft).
- **Passwords**: Argon2id (m=19456, t=2, p=1). Never log them; constant-time comparison only.
- **Social**: Sign in with Apple (mandatory on iOS if you offer Google), Google. Verify the
  provider ID token signature and `aud` server-side — never trust a client-decoded profile.
  Apple tokens must also carry the SHA-256 of a **nonce** the app sends alongside, so a token
  lifted from another sign-in cannot be replayed. A provider email is linked to an existing
  account, or claimed for a new one, only when the provider says it is verified.
- **Deleting an account revokes its Apple sign-in** (App Review requires it). At sign-in the
  API redeems the app's one-time authorization code for an Apple refresh token and keeps it on
  the `OAuthAccount` row for this alone; deletion sends it to Apple's revoke endpoint first.
  The token is inert without `APPLE_PRIVATE_KEY_PEM`, which never touches the database, and is
  left out of the data export. Revocation is best-effort — Apple being down never blocks a
  deletion — and its outcome is written to the deletion's audit log entry.
- **Never ship `host.exp.Exponent` in `APPLE_CLIENT_IDS`.** It is Expo Go's audience, shared by
  every Expo Go project, so any of them could mint a token the API accepts. It exists for
  testing from Expo Go; the API logs a warning at start-up while it is set.
- Store tokens in `expo-secure-store` (Keychain / Android Keystore), never `AsyncStorage`.

## Authorization

Three layers, all server-side, in order: authentication → role (platform + per-academy) →
entitlement. A coach is a coach *of a specific academy*; every academy-scoped query filters
by membership, and IDs are UUIDv7 so they can't be enumerated.

## Transport & headers

TLS everywhere, HSTS, `helmet` defaults, CORS locked to known origins (the mobile app sends
no Origin — do not use CORS as your auth), and certificate-pinning optional in the app for
the auth endpoints.

## Input handling

Every request body/query is parsed with the shared Zod schema at the controller boundary —
unknown keys stripped, sizes bounded. Prisma parameterizes all SQL; any raw query uses
`$queryRaw` tagged templates, never string concatenation. Uploads are checked for
content-type and size, and are stored by the provider, not by your API.

## Rate limits

| Endpoint | Limit |
|---|---|
| `POST /auth/login`, `/auth/register` | 5 / 15 min per IP **and** per account |
| `POST /auth/refresh` | 30 / hour per user |
| `GET /media/*/playback` | 60 / hour per user |
| Everything else | 300 / 15 min per user |

Backed by Redis so limits hold across instances. Login failures return a generic message and
a constant-ish response time (no user enumeration).

## Webhooks

Signature-verified (`Stripe-Signature`, RevenueCat auth header, Cloudflare webhook secret),
timestamp-checked against replay, and idempotent via a `ProcessedEvent` table. Webhook
handlers are the only path that grants entitlements.

## Data protection & privacy

- PII is limited to email, display name, and optional belt/weight. No training injuries, no
  health data unless you add HealthKit — that brings its own consent rules.
- Minors: BJJ academies have kids' classes. If you allow under-13 accounts you inherit
  COPPA/GDPR-K obligations — the safer design is **academy-managed child profiles owned by a
  parent account**, with no direct login, no social features, and no ads.
- GDPR: `DELETE /me` performs a real cascading delete (or irreversible anonymization of
  training history), and `GET /me/export` returns a JSON archive. Both are App Store
  requirements for account-creating apps, not just legal ones.
- Backups: daily automated Postgres snapshots, 30-day retention, and a **restore you have
  actually tested**.

## Secrets & supply chain

No secrets in the repo (`.env.example` documents names only); platform secret store in
staging/production; `pnpm audit` and Dependabot in CI; lockfile committed; `--frozen-lockfile`
in CI builds.

## Mobile specifics

- Never ship a signing key, Stripe secret key, or admin token in the app bundle —
  anything in the binary is public.
- Certificate the paywall server-side: the app asking "am I pro?" is a UI hint; the API
  refusing to sign a playback token is the enforcement.
- Obfuscation is not security. Assume the client is hostile and the design still holds.
