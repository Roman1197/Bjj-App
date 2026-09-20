# BJJ App

A Brazilian Jiu-Jitsu training platform for **iOS and Android** with its own backend —
a searchable technique library (submissions, sweeps, passes, escapes, drills), structured
programs, training logs, and coach tools for academies. Built to be monetized from day one
through subscription tiers, **early access** windows, and premium programs.

## What's in here

```
apps/api          NestJS + Fastify + PostgreSQL/Prisma + Redis
apps/mobile       Expo (React Native) app — athlete and coach in one binary
packages/shared   Zod schemas + types shared by app and API (the contract)
infra             docker-compose, API Dockerfile, deploy notes
docs              architecture, data model, monetization, security, roadmap, ADRs
```

## Read this first

| Document                                         | What it answers                                               |
| ------------------------------------------------ | ------------------------------------------------------------- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)     | The stack, the topology, and why each piece was chosen        |
| [docs/MONETIZATION.md](docs/MONETIZATION.md)     | Tiers, early-access mechanics, store rules, RevenueCat wiring |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md)         | Why the tables look like they do                              |
| [docs/API.md](docs/API.md)                       | Every endpoint                                                |
| [docs/SECURITY.md](docs/SECURITY.md)             | Auth, rate limits, webhooks, GDPR, kids' classes              |
| [docs/VIDEO-PIPELINE.md](docs/VIDEO-PIPELINE.md) | Upload, signed playback, cost control                         |
| [docs/ROADMAP.md](docs/ROADMAP.md)               | What to build in what order, and what to skip                 |
| [docs/adr/](docs/adr/)                           | The four decisions that shape everything else                 |

## Quick start

### The whole backend in one command

With Docker running on your computer:

```bash
pnpm stack:up          # postgres + redis + migrations + seed + API on :3000
```

That builds the API image, waits for the databases, runs the migrations and the seed once,
then starts the API. `pnpm stack:down` stops it; `pnpm stack:reset` also wipes the data.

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

It prints the address it chose, the runners-up it rejected, and a health URL to try from the
phone's browser before you scan anything:

```
  Serving to your phone on 192.168.1.42  (interface: Wi-Fi)
  API    http://192.168.1.42:3000/v1
  Metro  exp://192.168.1.42:8081   <- scan the QR with Expo Go
  Test it from the phone's browser first:  http://192.168.1.42:3000/v1/health
```

If that health URL returns `{"status":"ok",...}` on the phone, the network is fine and
anything still broken is Expo's end. If it hangs, stop and fix the network first — on Windows
that is almost always the firewall (below).

**Expo on your machine** (the backend still in Docker). More reliable for day-to-day work,
because Metro watches your files directly:

```bash
pnpm stack:up                      # backend only
pnpm install && pnpm --filter @bjj/shared build
pnpm --filter @bjj/mobile dev      # scan the QR, or press i / a for a simulator
```

### On Windows, do these two things first

**Run it from PowerShell, not from WSL.** WSL2 sits behind its own NAT, so the address found
in there is one only Windows can reach — never the phone. `pnpm phone` warns when it detects
WSL, but the fix is to run it from PowerShell, where Docker Desktop publishes the ports to the
Windows host. (Windows 11 mirrored networking mode is the exception.)

**Open the firewall.** Windows silently drops inbound 3000 and 8081, which looks exactly like
"phone on the wrong network". In PowerShell _as Administrator_, once:

```powershell
New-NetFirewallRule -DisplayName "BJJ API 3000"   -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow -Profile Private
New-NetFirewallRule -DisplayName "BJJ Metro 8081" -Direction Inbound -LocalPort 8081 -Protocol TCP -Action Allow -Profile Private
```

Those rules apply to the `Private` profile, so your wifi has to be classified as private:

```powershell
Get-NetConnectionProfile                                                  # NetworkCategory?
Set-NetConnectionProfile -InterfaceAlias "Wi-Fi" -NetworkCategory Private # if it says Public
```

PowerShell has no `VAR=value command` syntax, so the environment overrides in this README are
written `$env:LAN_IP="192.168.1.42"; pnpm phone` there.

### If the phone will not load it

| What you see                                                               | Usually                                                                                                                                                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expo Go says the project needs a different SDK                             | Update Expo Go from the store — this app is on SDK 54                                                                                                                                          |
| QR scans, then "could not connect to the development server"               | On Windows, the firewall — see above. Otherwise the phone is on a different network: guest wifi and band-splitting APs are the usual culprits, and some routers block client-to-client traffic |
| App loads, then "Could not reach the API at http://…"                      | The message names the URL it tried. `curl` that URL from your computer: if it works there but not on the phone, it is the network, not the API                                                 |
| `pnpm phone` picks the wrong address                                       | It prints the runners-up it found; pick one with `LAN_IP=192.168.x.x pnpm phone` (PowerShell: `$env:LAN_IP="192.168.x.x"; pnpm phone`)                                                         |
| The address it picked is `192.168.56.x` or similar, and nothing reaches it | A VirtualBox or VMware host-only adapter. Those are filtered now, so update your checkout; set `LAN_IP` if one still slips through                                                             |
| Run from WSL and the phone cannot reach anything                           | WSL2's NAT. Run `pnpm phone` from PowerShell instead                                                                                                                                           |
| Your edits do not show up                                                  | Known bind-mount limitation on macOS and Windows. Restart the `expo` container, or run Expo natively                                                                                           |
| Metro exits at start-up with `TypeError: fetch failed`                     | Expo's CLI checks your dependency versions against `api.expo.dev` and gives up if it cannot reach it. `EXPO_OFFLINE=1 pnpm phone` skips that check                                             |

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

```bash
pnpm typecheck    # shared + api + mobile
pnpm test
```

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
