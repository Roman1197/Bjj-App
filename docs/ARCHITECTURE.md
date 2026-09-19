# BJJ App — System Architecture

A cross-platform (iOS + Android) Brazilian Jiu-Jitsu training platform with two audiences
sharing one codebase and one backend:

- **Athletes / practitioners** — browse a technique library (submissions, sweeps, passes,
  escapes, takedowns), follow structured programs, drill along, log training, track progress.
- **Coaches / academies** — publish their own content, assign programs to students, track
  student progress and attendance, and monetize their material.

Monetization is a first-class part of the domain model from day one: subscription tiers,
early access windows, and one-off program purchases — all enforced **server side**.

---

## 1. Stack at a glance

| Layer | Choice | Why |
|---|---|---|
| Mobile app | **Expo (React Native) + TypeScript + expo-router** | One codebase for iOS + Android, OTA updates for JS-only fixes, no Xcode/Gradle babysitting early on |
| State/data | **TanStack Query** + Zustand | Server state cached & offline-friendly; tiny client state store |
| Backend | **NestJS 11 on Fastify + TypeScript** | Module boundaries that match the domain, DI for testability, one language across the stack |
| Database | **PostgreSQL 16 + Prisma** | Relational domain (people, gyms, curricula, entitlements), strong constraints, typed access |
| Cache/queues | **Redis + BullMQ** | Sessions/rate limits, transcode callbacks, push fan-out, feed precomputation |
| Video | **Cloudflare Stream** (or Mux) + **signed playback tokens** | Adaptive HLS, cheap egress, per-user short-lived playback authorization |
| Files/images | S3-compatible object storage + CDN | Thumbnails, avatars, attachments |
| Auth | Own JWT (access + rotating refresh) + Sign in with Apple / Google | Full control of the entitlement claim; Apple sign-in is mandatory on iOS once you ship Google sign-in |
| Payments | **RevenueCat** over StoreKit 2 / Google Play Billing; **Stripe** for web + B2B gym plans | Apple/Google require IAP for in-app digital content; RevenueCat normalizes receipts and webhooks |
| Search | Postgres full-text + trigram (→ Meilisearch/Typesense later) | Avoid a second datastore until the catalog is big |
| Push | Expo Notifications (APNs/FCM under the hood) | Assignment reminders, new-drop alerts, streaks |
| Observability | Sentry (app + API), OpenTelemetry → Grafana/Datadog, PostHog for product analytics | Crash + funnel visibility before you spend on ads |
| CI/CD | GitHub Actions; EAS Build/Submit for mobile; Docker image → Fly.io/Render/ECS | Cheap to start, no lock-in |

> **Why not Flutter/Swift+Kotlin?** A two-native-codebase build triples the cost of every
> screen for a solo/small team. Expo gives you native modules when you need them
> (video, IAP, health) via config plugins, and you can eject to bare React Native without a rewrite.

---

## 2. High-level topology

```
                    ┌──────────────────────────────────┐
   iOS / Android    │  Expo app (athlete + coach modes) │
   ────────────────▶│  expo-router · TanStack Query     │
                    │  RevenueCat SDK · expo-video      │
                    └───────────────┬──────────────────┘
                                    │ HTTPS (JWT access token)
                                    ▼
                    ┌──────────────────────────────────┐
                    │  API — NestJS/Fastify            │
                    │  auth · catalog · programs ·     │
                    │  progress · academies ·          │
                    │  entitlements · media · billing  │
                    └───┬──────────┬─────────┬─────────┘
                        │          │         │
             ┌──────────▼───┐  ┌───▼────┐  ┌─▼──────────────┐
             │ PostgreSQL   │  │ Redis  │  │ BullMQ workers │
             │ (source of   │  │ cache  │  │ push, webhooks,│
             │  truth)      │  │ + rate │  │ transcode hooks│
             └──────────────┘  └────────┘  └────────────────┘
                        │
        ┌───────────────┼────────────────────────────┐
        ▼               ▼                            ▼
 Cloudflare Stream   S3 + CDN                RevenueCat / Stripe
 (signed HLS)        (images)                (webhooks → entitlements)
```

The mobile app **never** talks to Cloudflare Stream, Stripe, or the database directly.
Every privileged read goes through the API so entitlement checks cannot be bypassed by
patching the client.

---

## 3. Repository layout (pnpm + Turborepo monorepo)

```
bjj-app/
├── apps/
│   ├── api/                  NestJS backend
│   │   ├── prisma/schema.prisma
│   │   └── src/
│   │       ├── auth/         login, refresh rotation, OAuth, guards
│   │       ├── users/        profile, belt/stripes, devices
│   │       ├── academies/    gyms, memberships, invites, coach roster
│   │       ├── catalog/      techniques, drills, positions, tags, search
│   │       ├── programs/     courses → modules → lessons, enrollment
│   │       ├── progress/     lesson completion, training log, streaks
│   │       ├── assignments/  coach → athlete homework
│   │       ├── entitlements/ tier resolution + content gating guard
│   │       ├── billing/      RevenueCat + Stripe webhooks, products
│   │       ├── media/        upload intents, signed playback tokens
│   │       └── common/       config, prisma, logging, pagination, errors
│   └── mobile/               Expo app (athlete + coach experiences)
├── packages/
│   └── shared/               Zod schemas + DTO types shared by app & API
├── infra/                    docker-compose, Dockerfile, deploy notes
└── docs/                     this file, ADRs, data model, monetization, security
```

Shared Zod schemas are the contract: the API validates inbound payloads with them and the
app infers its TypeScript types from the same source, so a breaking API change fails the
app's typecheck in CI.

---

## 4. Domain model (summary)

Full field-level detail lives in [`DATA-MODEL.md`](./DATA-MODEL.md) and
[`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

**People & orgs**
`User` → `Profile` (belt, stripes, weight class, start date) → `AcademyMembership`
(role: `OWNER | COACH | ATHLETE`) → `Academy`. A user can belong to several academies;
role is per-academy, not global.

**Content**
`Technique` is the atom — typed (`SUBMISSION`, `SWEEP`, `PASS`, `ESCAPE`, `TAKEDOWN`,
`GUARD`, `CONTROL`, `DRILL`), anchored to a `Position` (closed guard, half guard, mount,
back, side control, standing…), tagged (gi/no-gi, level, IBJJF-legal), and linked to
`Video` assets. Techniques relate to each other (`setup-for`, `counter-to`, `variation-of`) —
this graph is what makes a BJJ app genuinely useful instead of a video list.

**Curriculum**
`Program` → `ProgramModule` → `Lesson`. A lesson points at a technique/drill plus its own
video and coaching notes. `Enrollment` + `LessonProgress` track completion.

**Training**
`TrainingSession` (date, duration, gi/no-gi, rounds), `TrainingSessionEntry` (what was drilled),
`Note` (private athlete notes on any technique), `Favorite`/`Collection` (personal playlists).

**Coaching**
`Assignment` links a coach, an athlete (or a whole academy), and a program/technique with a
due date. Coaches see a roster with per-athlete progress; athletes see a "this week" list.

**Commerce**
`Product` → `Price`, `Subscription`, `Purchase`, `Entitlement`. Content carries
`accessTier` (`FREE | PRO | ELITE`), `publishedAt`, and `earlyAccessFrom` —
see [`MONETIZATION.md`](./MONETIZATION.md).

---

## 5. Access control

Three independent checks, applied in this order, all server-side:

1. **Authentication** — valid, unexpired access JWT (`JwtAuthGuard`, global; opt out with `@Public()`).
2. **Authorization (RBAC)** — platform role (`USER | CREATOR | ADMIN`) via `@Roles()`, plus
   per-academy role via `AcademyRoleGuard` (a coach of gym A is not a coach of gym B).
3. **Entitlement** — does this user's *effective tier* unlock this *content*
   (`@RequiresTier(...)` + `EntitlementGuard`)?

Effective tier is computed by `EntitlementsService` from, highest wins:
staff grant → active subscription (RevenueCat) → academy seat granted by a paying gym →
one-off program purchase → `FREE`. It is cached in Redis for 60s and invalidated on any
billing webhook. It is **never** read from a client-supplied claim.

Content release rule (single source of truth, `entitlements/content-access.ts`):

```
visible(content) =
     content.publishedAt <= now
  OR content.earlyAccessFrom <= now          // announced to EVERYONE, tier-independent
```
```
playable(user, content) =
     visible(content)
 AND tier(user) >= content.accessTier
 AND (content.publishedAt <= now OR tier(user) >= content.earlyAccessTier)
```

Visibility deliberately ignores tier: setting `earlyAccessFrom` *announces* a drop to the whole
audience, so lower tiers see it locked with a countdown, which is the upgrade prompt. Only the
early-access tier can play it before `publishedAt`. Content with a future `publishedAt` and no
`earlyAccessFrom` stays fully hidden, so a private scheduled release is still the default.

Locked content is still **listed** (with a lock badge and a preview clip) — that is the
conversion surface. Only the signed playback token is withheld.

A one-off program purchase satisfies the `accessTier` check but not the clock
(`isPlayableWithPurchase`): an early-access window is what a subscription tier buys, so a buyer
waits for publication like everyone else.

---

## 6. Video pipeline

See [`VIDEO-PIPELINE.md`](./VIDEO-PIPELINE.md). In short:

1. Coach requests an upload → API returns a **one-time direct-upload URL** from Cloudflare
   Stream and creates a `Video` row in `PENDING`.
2. The client uploads straight to Cloudflare (bytes never touch your API).
3. Cloudflare webhook → API marks `READY`, stores `playbackId`, duration, thumbnail.
4. Playback: app asks `GET /media/:videoId/playback` → API runs the entitlement check →
   returns a **signed HLS URL valid for ~2 hours**, scoped to that user.

Downloads for offline drilling are a paid-tier feature: same signed URL, plus an encrypted
local cache with a server-checked expiry on app launch.

---

## 7. Offline & performance

- TanStack Query cache persisted to MMKV → the technique library and today's assignments
  open instantly and work on gym wifi that barely exists.
- List endpoints are cursor-paginated (`?cursor=&limit=`) and return thin projections;
  detail endpoints return the full object.
- Images via CDN with `?width=` transforms; HLS handles video bitrate adaptation.
- Postgres indices on every filter combination the catalog screen uses
  (`(type, positionId, publishedAt)`, GIN on tags, trigram on title).

---

## 8. Environments & delivery

`local` (docker-compose) → `staging` (own DB + Stream test + RevenueCat sandbox) → `production`.

- API: Docker image built in CI, deployed to Fly.io/Render (start) — migrations run as a
  release step (`prisma migrate deploy`), never on boot from multiple instances.
- Mobile: EAS Build → TestFlight / Play internal testing; `expo-updates` for JS-only hotfixes
  (never for anything that changes native modules or the paywall's store logic).
- Secrets in the platform's secret store; `.env.example` documents every variable.

---

## 9. Build order (what to actually do first)

Detailed in [`ROADMAP.md`](./ROADMAP.md). The short version:

1. **Weeks 1–3 — spine**: auth, profile, technique catalog with real video, search/filter.
2. **Weeks 4–6 — retention**: favorites, notes, training log, streaks, push reminders.
3. **Weeks 7–9 — money**: programs, RevenueCat subscriptions, entitlement gating, paywall, early access.
4. **Weeks 10–13 — coaches**: academies, rosters, assignments, coach analytics, gym seats (B2B revenue).
5. **Later**: offline downloads, social feed, competition prep, Apple Watch/HealthKit.

Ship step 1 to TestFlight with 20 real training partners before building step 3.
