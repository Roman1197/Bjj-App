# BJJ App

A Brazilian Jiu-Jitsu training platform for **iOS and Android** with its own backend —
a searchable technique library (submissions, sweeps, passes, escapes, drills), structured
programs, training logs, and coach tools for academies. Built to be monetized from day one
through subscription tiers, **early access** windows, and premium programs.

## What's in here

```
apps/api          NestJS + Fastify + PostgreSQL/Prisma + Redis
apps/mobile       Expo (React Native) app — athlete and coach in one binary
apps/kmp          Kotlin Multiplatform app (Compose) — the rewrite, Android APK built in CI
apps/admin        Admin website (React + Vite): content, drills, translations, users
packages/shared   Zod schemas + types shared by app and API (the contract)
infra             docker-compose, API Dockerfile, deploy notes
docs              architecture, data model, monetization, security, roadmap, ADRs
```

## Read this first

| Document | What it answers |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | The stack, the topology, and why each piece was chosen |
| [docs/MONETIZATION.md](docs/MONETIZATION.md) | Tiers, early-access mechanics, store rules, RevenueCat wiring |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Why the tables look like they do |
| [docs/API.md](docs/API.md) | Every endpoint |
| [docs/SECURITY.md](docs/SECURITY.md) | Auth, rate limits, webhooks, GDPR, kids' classes |
| [docs/VIDEO-PIPELINE.md](docs/VIDEO-PIPELINE.md) | Upload, signed playback, cost control |
| [docs/ROADMAP.md](docs/ROADMAP.md) | What to build in what order, and what to skip |
| [docs/TRAINING-ENGINE.md](docs/TRAINING-ENGINE.md) | Warm-ups, the session builder, and where its paywall sits |
| [docs/curriculum/](docs/curriculum/) | The technique curriculum, authored belt by belt, and the exercises in `drills/` |
| [docs/adr/](docs/adr/) | The four decisions that shape everything else |

## Quick start

### The whole backend in one command

With Docker running on your computer:

```bash
pnpm stack:up          # postgres + redis + migrations + seed + API on :3000
```

That builds the API image, waits for the databases, runs the migrations and the seed once,
then starts the API. `pnpm stack:down` stops it; `pnpm stack:reset` also wipes the data.

The seed has six demonstration techniques. To load the 600-technique curriculum from
[docs/curriculum/](docs/curriculum/):

```bash
pnpm stack:curriculum   # import and publish all five belts
```

`--publish=white,blue` publishes only those belts and `--draft` publishes none; the rest stay
drafts, invisible in the app. Run it again after editing a batch file; see
[the curriculum README](docs/curriculum/README.md#importing).

To check it end to end — sign-up, the paywall, the early-access countdown, assignments,
attendance — against the stack you just started:

```bash
pnpm smoke             # ~70 checks over HTTP, on throwaway accounts it creates itself
```

`pnpm test` tests the rules; `pnpm smoke` tests that they survive Nest, Prisma, Postgres and
Redis. Point it elsewhere with `SMOKE_API_URL=https://staging.example.com/v1 pnpm smoke`.

And when it will not start at all:

```bash
pnpm doctor            # says what is wrong and what to run; needs nothing installed
```

It checks your toolchain, whether Docker is actually running, whether your checkout is behind,
what each container is doing, which ports are taken by something else, and what the API says —
then names the root cause rather than the three symptoms it causes.
Registration is rate-limited to 5 attempts per 15 minutes per IP, so back-to-back runs will
trip the limiter — `pnpm stack:reset`, or wait it out.

### Accounts: sign-up, Google, forgotten passwords

The app and the admin website both sign in with email and password, create accounts, and
reset a forgotten password by a six-digit code sent by email (valid 30 minutes, five tries,
at most three codes an hour per account; a reset signs out every other device).

**Email.** On the local stack every email goes to **Mailpit**, a test inbox at
**http://localhost:8025**: nothing leaves your computer. On a real server, set `SMTP_URL`
(for example `smtps://user:password@smtp.example.com:465`) and `MAIL_FROM` for the API.
Without `SMTP_URL` the API writes the email to its log instead of sending it.

**Continue with Google** needs three things from the
[Google Cloud console](https://console.cloud.google.com/apis/credentials), in one project:

1. An OAuth client of type **Web application**. Its client ID is what the app asks Google for.
2. An OAuth client of type **Android**, package `app.bjjdrills.mobile`, with the SHA-1 of the key
   that signs the APK. Preview builds use the committed key in `apps/kmp/androidApp`, whose SHA-1 is
   `F7:8E:85:0E:FA:61:80:73:12:0F:A2:A6:71:B5:EC:BA:60:17:3B:05`. A store build adds its own.
3. The web client ID in two places: the API's `GOOGLE_CLIENT_IDS` (it accepts only tokens made
   for it), and the app build's `GOOGLE_WEB_CLIENT_ID`: a repository variable of that name for
   the CI-built APK (Settings → Secrets and variables → Actions → Variables), or
   `-PgoogleWebClientId=...` locally. It is an identifier, not a secret.

A build without it shows the button and explains what is missing. The first Google sign-in
creates the account; an existing account with the same verified email is joined to it.

### Then the app, on your phone

Two ways, both needing your phone on the same wifi.

**Everything in Docker**, including the Metro dev server — nothing to install on your machine
but Docker:

```bash
pnpm phone       # the stack + Metro, with your LAN address detected for you
```

Scan the QR with Expo Go. This is the least setup, but file watching across a bind mount is
unreliable on macOS and Windows, so **hot reload may not pick up your edits** — restart the
`expo` container when that happens.

**Expo on your machine** (the backend still in Docker). More reliable for day-to-day work,
because Metro watches your files directly:

```bash
pnpm stack:up                      # backend only
pnpm install && pnpm --filter @bjj/shared build
pnpm --filter @bjj/mobile dev      # scan the QR, or press i / a for a simulator
```

### If the phone will not load it

| What you see | Usually |
|---|---|
| Expo Go says the project needs a different SDK | Update Expo Go from the store — this app is on SDK 54 |
| QR scans, then "could not connect to the development server" | Phone on a different network. Guest wifi and band-splitting APs are the usual culprits; some routers also block client-to-client traffic |
| App loads, then "Could not reach the API at http://…" | The message names the URL it tried. `curl` that URL from your computer: if it works there but not on the phone, it is the network, not the API |
| `pnpm phone` picks the wrong address | `LAN_IP=192.168.x.x pnpm phone` |
| Your edits do not show up | Known bind-mount limitation on macOS and Windows. Restart the `expo` container, or run Expo natively |
| Metro exits at start-up with `TypeError: fetch failed` | Expo's CLI checks your dependency versions against `api.expo.dev` and gives up if it cannot reach it. `EXPO_OFFLINE=1 pnpm phone` skips that check |

**No IP to configure.** The app derives the API address from the dev server your phone already
connected to, so `pnpm stack:up` on the computer and Expo Go on the phone is the whole setup.
Both devices do need to be on the same wifi.

Override it when you need to — a staging API, or the API on a different port:

```bash
EXPO_PUBLIC_API_URL=https://api.example.com/v1 pnpm --filter @bjj/mobile dev
```

If the app says it cannot reach the API, the message names the exact URL it tried — usually
either the stack is not running or the phone is on a different network (guest wifi is the
common culprit).

### Without Docker

```bash
pnpm install                                      # also generates the Prisma client
cp apps/api/.env.example apps/api/.env            # set JWT_SECRET at minimum
pnpm --filter @bjj/shared build
pnpm --filter @bjj/api exec prisma migrate deploy
pnpm --filter @bjj/api seed
pnpm --filter @bjj/api dev                        # http://localhost:3000/v1/health
```

Any Postgres 16 and Redis will do; point `DATABASE_URL` and `REDIS_URL` at them.

### Sign in with the seeded data

Register any email in the app, then give yourself a paid tier to see the locked content unlock:

```sql
-- psql: grant ELITE for 30 days (this is what the RevenueCat webhook does)
INSERT INTO "Entitlement" (id, "userId", tier, source, "startsAt", "expiresAt", "createdAt")
SELECT gen_random_uuid(), id, 'ELITE', 'STAFF_GRANT', now(), now() + interval '30 days', now()
FROM "User" WHERE email = 'you@example.com';
```

Create an academy in the app to unlock the Coach tab.

**Admin.** `pnpm stack:up` seeds an admin account, `admin@bjj.local` / `admin-local-1`
(set `ADMIN_EMAIL` / `ADMIN_PASSWORD` to change it; local only, never use these on a real
server). An admin sees every technique and program, early access included, and the Coach tab
reaches every academy; writes at a gym the admin doesn't belong to go to the audit log. To make
an existing account an admin, or take it back:

```bash
pnpm --filter @bjj/api admin:grant you@example.com
pnpm --filter @bjj/api admin:grant you@example.com --revoke
```

**The admin website** is on **http://localhost:8080** once the stack is up. Sign in with an
admin account to manage everything the app shows: techniques, positions and tags, programs
with their modules and lessons, the drill animations (with a live preview), the content
translations, users and their plans, academies, and the audit log of every change. Phones get
the changes the next time the app loads. See [apps/admin/README.md](apps/admin/README.md).

```bash
pnpm typecheck    # shared + api + mobile
pnpm test
```

## Project graph

[graphify-out/](graphify-out/) is a map of the code made with
[graphify](https://pypi.org/project/graphifyy/): every class, function, screen, route and
dependency across the API, the app, the admin site and the shared contract, with what calls or
uses what, grouped into named areas.

- **graph.html**: open it in a browser to explore, search, and switch areas on and off.
- **GRAPH_REPORT.md**: the most connected pieces, the areas, and cross-cutting links.
- **graph.json**: the raw graph, for `graphify query "how does password reset work"`,
  `graphify path "AuthController" "MailService"` or `graphify explain "HttpBackend"`.

It was built from the code alone (no AI, no API key). After changes, refresh it with
`pip install "graphifyy[sql]" && graphify update .`

## The three rules this architecture is built on

1. **The server decides what unlocks.** The access token carries no entitlement claim. Every
   paid video needs a short-lived signed playback token the API only issues after checking the
   database, so a patched client gains nothing. See [ADR 0002](docs/adr/0002-entitlements-server-side.md).
2. **Locked content is shown, not hidden.** A premium technique appears in the catalog with a
   lock badge, a free 30-second preview, and a countdown when it's in an early-access window.
   That listing is the conversion surface; hiding it just hides your product.
3. **One contract.** Request and response shapes live once, as Zod schemas in
   `packages/shared`. The API validates with them, the app infers its types from them, and a
   breaking change fails CI instead of a shipped binary.

## Status

The backend is real and running: 43 endpoints, a 35-table schema with reviewed migrations,
auth with rotating refresh tokens and replay detection, per-academy authorization, Redis-backed
rate limits, the RevenueCat webhook with idempotency, and signed video playback. `pnpm
typecheck` and `pnpm test` are green (60 tests), and the flows have been exercised against a
live Postgres and Redis: register → browse → subscribe → unlock → expire → re-lock;
coach → roster → assign → athlete completes → cohort count moves; and
browse a program → enrol → watch a lesson → progress lands; and
start a class → take the register → attendance rates and streaks move.

The Expo app covers the athlete screens (library with techniques and programs, technique detail,
program detail and lesson player, training log, assignments from your coach, profile, paywall,
sign-in) and the coach screens (dashboard, roster, athlete detail, assignment list, assign flow,
attendance register, create academy). It typechecks and bundles, but has not been run on a
simulator yet. See
[apps/mobile/README.md](apps/mobile/README.md) for what's still to do.

Not built yet: content admin UI, Stripe web/gym checkout, push delivery, offline downloads.
[docs/ROADMAP.md](docs/ROADMAP.md) puts these in order.
