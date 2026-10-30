# Data Model

Authoritative definition: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).
This page explains *why* the tables look the way they do.

## Conventions

- **UUIDv7 primary keys** — time-sortable (so `ORDER BY id DESC` is "newest first" and a
  single `id` is a valid keyset cursor) and non-enumerable (nobody can walk your catalog).
- **Money in minor units** (`amountCents: Int`) with an ISO-4217 `currency`. Never floats.
- **Hard delete for user data** (GDPR, `DELETE /me` cascades), **soft delete for content**
  (`Technique.deletedAt`) so training history keeps its references.
- Every filter combination the app ships has a matching index.

## People

`User` holds only credentials and platform role; everything human lives in `Profile`
(belt, stripes, weight, timezone). Splitting them means the hot auth path reads a narrow row,
and a profile change never touches the credential table.

`RefreshToken` stores an HMAC of the token (not Argon2 — it's looked up by hash, and the token
is already 256 bits of CSPRNG output) plus a `familyId`. Reuse of a consumed token revokes the
whole family: that is how stolen-token replay is detected.

## Academies

Roles are **per academy** (`AcademyMembership.role`), never global. A coach at one gym has no
authority at another, and the `AcademyRoleGuard` enforces it on every academy-scoped route.
`seatActive` marks members covered by a gym's paid plan — the B2B revenue path.

## Content

`Technique` is the atom, and `TechniqueRelation` is what makes this more than a video list:
`SETUP_FOR`, `COUNTER_TO`, `VARIATION_OF`, `FOLLOW_UP`, `ESCAPE_FROM`. That graph powers
"what leads here" and "what beats this", which is the feature people describe when they
recommend a BJJ app to a training partner.

`aliases` is a text array because the same move has four names depending on who taught it
("juji gatame", "cross armbar"), and search must find all of them.

Release control lives on the content row itself — `accessTier`, `publishedAt`,
`earlyAccessFrom`, `earlyAccessTier` — so the visibility rule is one composable predicate
(`entitlements/content-access.ts`) rather than logic scattered across endpoints.

## Curriculum

`Program → ProgramModule → Lesson`. A lesson points at a `Technique` *and* can carry its own
video and coaching notes, because the same armbar appears in a fundamentals course and in a
competition course with different instruction. `Lesson.isPreview` is the free sample inside a
paid program.

## Attendance

`ClassSession` is a class the academy **held**; `TrainingSession` is what an athlete logged for
themselves. Keeping them separate matters: a coach marking you present is a record *about* you
made by someone else, and silently writing rows into your personal training log from their tap
would corrupt data you own.

`Attendance` is one row per (class, athlete), and **no row means "not marked", not "absent"**. A
coach who ticks only the people in the room must not generate absence records for everyone else
— that would wreck every attendance rate in the gym. `ABSENT` and `EXCUSED` are deliberate,
explicit records, and `markedById` is stored because attendance is authored by someone.

`EXCUSED` leaves the class out of the denominator entirely, so an injured athlete cleared to be
away does not watch their rate decay. It also neither breaks nor extends a streak.

`ClassSchedule` is the weekly timetable: "Mondays, 18:00, no-gi". It is a **template, never a
class**. A `ClassSession` is created from a slot only when a coach opens that day's register,
because rates count the classes that exist — pre-creating a season of future classes would mark
every athlete absent from all of them. `(scheduleId, startsAt)` is unique, so two coaches opening
the same slot get the same class. The session copies the slot's title and times rather than
pointing at them, so editing the timetable never rewrites history, and removing a slot leaves its
classes in place with `scheduleId` cleared.

Slot times are **wall-clock minutes in `Academy.timezone`**, never UTC offsets, so 18:00 stays
18:00 on the gym's clock through daylight-saving changes. The conversion lives in
`attendance/timetable-math.ts` and uses `Intl` alone.

There is deliberately no recurring-schedule model. A coach creates the class they are standing
in front of. A weekly timetable — with its holidays, cancellations and one-off changes — is a
feature of its own, and generating classes from a guessed pattern would produce phantom classes
nobody attended and rates computed against them.

## Commerce

`Product → Price` mirrors the SKUs in App Store Connect / Play Console / Stripe, so prices and
paywall copy are server-driven and changeable without an app release.

`Subscription` and `Purchase` record *what the store told us*. `Entitlement` records
*what the user may open* — one row per grant, with `source` (`SUBSCRIPTION`, `PURCHASE`,
`ACADEMY_SEAT`, `STAFF_GRANT`, `PROMO`), an optional `programId` for one-off unlocks, and
`expiresAt`. Every gate in the codebase reads only `Entitlement`. Adding a payment source
means writing to that table and nothing else.

`AssignmentCompletion` is one row per (assignment, athlete). A gym-wide assignment is a single
`Assignment` row shared by every member, so per-athlete progress cannot live on it: without
this table, one athlete marking the homework done would mark it done for the whole gym, and a
coach could never see "7 of 24 finished". `Assignment.status` remains the *coach's* lifecycle
for the assignment itself; athletes only ever write `AssignmentCompletion`.

`ProcessedEvent` is webhook idempotency: stores retry, and a double-applied `RENEWAL` would
silently extend a subscription for free.

`AuditLog` records every entitlement change and role change. When a customer emails "I paid
and it's still locked", you answer in thirty seconds instead of thirty minutes.

## Indexing notes

| Index | Query it serves |
|---|---|
| `Technique(type, positionId, publishedAt)` | the catalog screen's main filter |
| `Technique(status, accessTier, publishedAt)` | visibility predicate on every list |
| `Entitlement(userId, expiresAt)` | effective-tier resolution, once per request |
| `Subscription(currentPeriodEnd)` | the nightly expiry sweep |
| `TrainingSession(userId, date)` | training log and streak computation |
| `Assignment(athleteId, status)` / `(academyId, dueAt)` | the athlete's "this week" list |
| `AssignmentCompletion(assignmentId, status)` | cohort completion counts on the coach's list |
| `ClassSession(academyId, startsAt)` | the coach's class list and attendance windows |
| `Attendance(userId, status)` / `(classSessionId, status)` | per-athlete rates and per-class headcounts |

When the catalog passes a few thousand items, add a GIN index on tags and a trigram index on
`name` before reaching for a separate search engine.
