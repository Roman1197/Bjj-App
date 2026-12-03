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
| POST | `/auth/social` | **public**, 10/15min. Apple/Google ID token verified against the provider's JWKS. Apple also needs `nonce`, and takes `authorizationCode` so deletion can revoke the sign-in |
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
| DELETE | `/me` | Real cascading delete (App Store requirement); revokes any Apple sign-in first. 204 |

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
| POST | `/programs/:programId/enroll` | 403 `UPGRADE_REQUIRED` (tier too low) or `EARLY_ACCESS_ONLY` (+`unlocksAt`) |
| PUT | `/lessons/:lessonId/progress` | Watch position; the server auto-completes at 90% |

`GET /programs/:slug` returns the whole curriculum even when locked — module and lesson titles
are the sales pitch. Locked lessons keep their title and drop their `notes`; `isPreview` marks
the free sample inside a paid program. `ProgramDetail` also carries `enrollment` and per-lesson
`isCompleted`, so the screen renders progress without a second request.

## Training & progress

| Method | Path | Notes |
|---|---|---|
| POST | `/training/sessions` | Log a session with drilled-technique entries |
| GET | `/training/sessions` | `?from=&to=&cursor=&limit=` |
| GET | `/training/stats` | Totals, week streak, most-drilled |

## Warm-ups, drills and the session builder

See [TRAINING-ENGINE.md](TRAINING-ENGINE.md).

| Method | Path | Notes |
|---|---|---|
| GET | `/training-drills` | Public. `?category=&mode=&ruleset=&positionSlug=`; lock badges per caller |
| GET | `/training-drills/:slug` | Public |
| POST | `/plans/session/generate` | Public. `{ goal, positionSlug?, minutes, mode, ruleset, seed? }` → an unsaved plan |
| POST | `/plans/cycle/generate` | **PRO**. Adds `{ weeks, sessionsPerWeek }` |
| POST | `/plans` | **PRO**. Save a previewed plan as it is |
| GET | `/plans` | Your saved plans, with sessions done |
| GET | `/plans/:id` | One plan, lock badges recomputed for your current tier |
| DELETE | `/plans/:id` | 204 |
| POST | `/plans/sessions/:sessionId/complete` | Writes a training-log session; 409 if already done |

## Academies (coach tools)

| Method | Path | Required academy role |
|---|---|---|
| POST | `/academies` | — (creator becomes `OWNER`) |
| POST | `/academies/join` | — (invite code; grants a seat if the gym's plan has one free) |
| GET | `/academies/:academyId` | `OWNER`, `COACH` — header + **invite code** + seat usage |
| GET | `/academies/:academyId/roster` | `OWNER`, `COACH` — `?sort=activity\|name\|belt\|joined&inactiveOnly=` |
| GET | `/academies/:academyId/athletes` | `OWNER`, `COACH` — thin list for the assign picker |
| GET | `/academies/:academyId/athletes/:athleteId` | `OWNER`, `COACH` — training, programs, assignments |
| GET | `/academies/:academyId/assignments` | `OWNER`, `COACH` — `?status=open\|completed\|all` with cohort completion |
| PATCH | `/academies/:academyId/members` | `OWNER` |

The invite code is a join credential, so `GET /academies/:academyId` is coach-only — an athlete
member gets 403, not a redacted body. `roster` defaults to `sort=activity`, which puts the
**least** active athletes first: the roster exists to spot who stopped showing up.

## Attendance (coach tools)

| Method | Path | Required academy role |
|---|---|---|
| POST | `/academies/:academyId/classes` | `OWNER`, `COACH` — all fields optional; titles itself from the time of day |
| GET | `/academies/:academyId/classes` | `OWNER`, `COACH` — `?from=&to=&limit=` with headcounts |
| GET | `/academies/:academyId/classes/:classId` | `OWNER`, `COACH` — the register: class + every roster member's status |
| PUT | `/academies/:academyId/classes/:classId/attendance` | `OWNER`, `COACH` — bulk, idempotent |
| DELETE | `/academies/:academyId/classes/:classId` | `OWNER`, `COACH` — attendance cascades, audit row survives |
| GET | `/academies/:academyId/timetable` | `OWNER`, `COACH` — the academy's `timezone` and weekly slots, Monday first |
| PUT | `/academies/:academyId/timetable/timezone` | `OWNER`, `COACH` — `{ timezone }` (IANA). Required before the first slot |
| POST | `/academies/:academyId/timetable` | `OWNER`, `COACH` — `{ weekday 1–7, startMinute 0–1439, durationMinutes?, ruleset?, title? }` |
| DELETE | `/academies/:academyId/timetable/:slotId` | `OWNER`, `COACH` — classes opened from it, and their registers, stay |
| GET | `/academies/:academyId/timetable/day` | `OWNER`, `COACH` — `?date=YYYY-MM-DD` (default: the gym's today); each slot with the class opened from it, if any |
| POST | `/academies/:academyId/timetable/:slotId/open` | `OWNER`, `COACH` — `{ date? }`. Find or create that day's class; idempotent, never a future day |

Athletes cannot reach any of this, not even to mark themselves: self-reported attendance is not
attendance. A `ClassSession` is a class the academy **held**, distinct from a `TrainingSession`,
which is what an athlete logs for themselves.

`PUT .../attendance` takes `{ entries: [{ userId, status }] }` where `status` is
`PRESENT | LATE | ABSENT | EXCUSED`, or `null` to clear the record. It only accepts athletes who
are members of that academy. The app sends only what changed, so re-saving is free.

## Assignments

| Method | Path | Notes |
|---|---|---|
| POST | `/assignments` | Coach-only, and only for athletes in an academy they coach |
| GET | `/assignments` | The athlete's open list (personal + gym-wide), with their own `myStatus` |
| PATCH | `/assignments/:assignmentId` | The athlete marks **their own** progress |

A gym-wide assignment is one shared `Assignment` row, so `PATCH` writes an
`AssignmentCompletion` row for the calling athlete and never the shared record — otherwise the
first athlete to finish would mark the homework done for the entire gym. Coach-facing
completion (`7/24 done`) is counted from those rows.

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
