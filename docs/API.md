# API Reference

Base URL: `https://api.example.com/v1` (URI versioning supplies the `/v1` prefix).
All authenticated requests send `Authorization: Bearer <accessToken>`.

Endpoints marked **public** work without a token but still *personalize* when one is present —
that is how an anonymous visitor browses the catalog and sees exactly what a FREE user sees.

## Auth

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/register` | **public**, 5/15min. → `AuthTokens` |
| POST | `/auth/login` | **public**, 5/15min. Generic error, no user enumeration |
| POST | `/auth/social` | **public**, 10/15min. Apple/Google ID token verified against the provider's JWKS |
| POST | `/auth/refresh` | **public**, 30/hour. Single-use rotation; replay revokes the token family |
| POST | `/auth/logout` | Revokes every refresh token for the user. 204 |

## Me

| Method | Path | Notes |
|---|---|---|
| GET | `/me` | Profile, academy memberships, effective entitlement |
| PATCH | `/me` | Belt, stripes, weight, timezone, locale. 204 |
| POST | `/me/devices` | Register an Expo push token. 204 |
| GET | `/me/entitlements` | `EntitlementSummary` — call after any purchase |
| GET | `/me/export` | GDPR JSON export |
| DELETE | `/me` | Real cascading delete (App Store requirement). 204 |

## Catalog

| Method | Path | Notes |
|---|---|---|
| GET | `/techniques` | **public**. `?q=&type=&positionSlug=&level=&ruleset=&tag=&playableOnly=&sort=&cursor=&limit=` |
| GET | `/techniques/:slug` | **public**. Detail + related-technique graph + `previewUrl` |
| GET | `/positions` | **public**. Static taxonomy for the filter UI |

Every list item carries `accessTier`, `isPlayable` and `unlocksAt`. Locked items are
**included** — they are the conversion surface, not an error.

## Programs

| Method | Path | Notes |
|---|---|---|
| GET | `/programs` | **public**. `?academyId=&cursor=&limit=` |
| GET | `/programs/:slug` | **public**. Full curriculum; locked lessons hide `notes`, keep titles |
| POST | `/programs/:programId/enroll` | 403 `UPGRADE_REQUIRED` when the tier is insufficient |

## Training & progress

| Method | Path | Notes |
|---|---|---|
| POST | `/training/sessions` | Log a session with drilled-technique entries |
| GET | `/training/sessions` | `?from=&to=&cursor=&limit=` |
| GET | `/training/stats` | Totals, week streak, most-drilled |
| PUT | `/lessons/:lessonId/progress` | Auto-completes at 90% watched |

## Academies (coach tools)

| Method | Path | Required academy role |
|---|---|---|
| POST | `/academies` | — (creator becomes `OWNER`) |
| POST | `/academies/join` | — (invite code; grants a seat if the gym's plan has one free) |
| GET | `/academies/:academyId/roster` | `OWNER`, `COACH` |
| PATCH | `/academies/:academyId/members` | `OWNER` |

## Assignments

| Method | Path | Notes |
|---|---|---|
| POST | `/assignments` | Coach-only, and only for athletes in an academy they coach |
| GET | `/assignments` | The athlete's open list (personal + gym-wide) |
| PATCH | `/assignments/:assignmentId` | Athlete updates their own status |

## Media

| Method | Path | Notes |
|---|---|---|
| POST | `/media/uploads` | `CREATOR`/`ADMIN`. Returns a one-time direct-upload URL |
| GET | `/media/:videoId/playback` | **public**, 60/hour. `PlaybackTicket` when entitled, `PreviewTicket` when not |

## Billing

| Method | Path | Notes |
|---|---|---|
| GET | `/billing/offerings` | **public**. Server-driven paywall copy and prices |
| POST | `/billing/webhooks/revenuecat` | **public**, shared-secret checked, idempotent by event id |

## Health

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Liveness — answers even when dependencies are down |
| GET | `/health/ready` | Readiness — checks Postgres and Redis |

## Error shape

```json
{ "message": "Validation failed",
  "errors": [{ "path": "minutes", "message": "Too big: expected number to be <=600" }] }
```

A paywall refusal is machine-readable so the app opens the right screen:

```json
{ "message": "Upgrade required", "code": "UPGRADE_REQUIRED",
  "requiredTier": "ELITE", "currentTier": "FREE" }
```
