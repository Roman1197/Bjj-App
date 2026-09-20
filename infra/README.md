# Infrastructure

## The full stack in Docker

```bash
pnpm stack:up        # build + postgres + redis + migrate + seed + API on :3000
pnpm stack:down      # stop
pnpm stack:reset     # stop and delete the database volume
```

Four services. `migrate` runs once and exits — migrations deliberately do not run from the
API's start-up, so two replicas can never race through the same migration. `api` waits for it
via `service_completed_successfully`, and for both databases to report healthy.

`JWT_SECRET` has a local-only default so the stack starts with no setup. Override it for
anything that leaves your machine:

```bash
JWT_SECRET=$(openssl rand -base64 48) pnpm stack:up
```

The seed is re-runnable, so `up` twice is safe. For a real deployment, run
`prisma migrate deploy` as a release step and drop the seed.

### Reaching it from a phone

The API publishes on `0.0.0.0:3000`, so any device on your wifi can reach it. The app works
this out for itself — it reuses the host the phone used to reach the Expo dev server — so
there is no address to configure. The app runs through Expo Go on the phone, not in Docker.

## Metro in Docker, for a phone

`pnpm phone` adds an `expo` service (compose profile `phone`) that runs the dev server, so a
phone can load the app without Node on the host.

It needs one thing compose cannot work out: `REACT_NATIVE_PACKAGER_HOSTNAME`, the address Expo
advertises to the phone. That must be the **host's** LAN IP — a phone cannot route to a
container's address — so `scripts/dev-phone.mjs` detects it and passes it in. Docker's own
bridge interfaces are skipped, since they look reachable from the host and are not from a
phone. Override with `LAN_IP=192.168.x.x pnpm phone`.

Only `app/`, `src/` and `app.json` are mounted. `node_modules` stays the container's own — the
host's holds binaries built for the host's platform, and mounting them over the image's is the
same mistake the `.dockerignore` exists to prevent.

Caveat: Metro's file watching across a bind mount is unreliable on macOS and Windows, so hot
reload may miss edits. Running Expo natively against the Dockerised backend avoids that, and
is the better default for day-to-day work.

## Databases only

```bash
pnpm db:up                                   # postgres + redis, nothing else
cp apps/api/.env.example apps/api/.env       # fill JWT_SECRET at minimum
pnpm --filter @bjj/shared build
pnpm --filter @bjj/api exec prisma migrate dev
pnpm --filter @bjj/api seed
pnpm dev
```

## Staging / production

| Concern | Recommendation |
|---|---|
| API hosting | Fly.io or Render to start (2 instances, rolling deploys). Move to ECS/GKE only when you have a platform engineer. |
| Postgres | Managed: Neon, Supabase, or RDS. Daily snapshots, 30-day retention, **test the restore**. |
| Redis | Upstash or the platform's managed Redis. It holds cache and rate limits only — losing it degrades, never corrupts. |
| Migrations | `prisma migrate deploy` as a **release command**, before new instances take traffic. Never on app boot. |
| Secrets | Platform secret store. Nothing sensitive in the repo or the image. |
| Video | Cloudflare Stream; keep the signing key in the secret store and rotate quarterly. |
| Mobile builds | EAS Build → TestFlight / Play internal track. `expo-updates` only for JS-only fixes. |

## Deploy checklist

1. `pnpm typecheck && pnpm test` green in CI.
2. Migration reviewed for lock behavior (adding a NOT NULL column to a large table needs a backfill plan).
3. `prisma migrate deploy` run as the release step.
4. Rolling restart; watch `/v1/health/ready` and Sentry for 10 minutes.
5. Roll back = redeploy the previous image. Migrations must therefore always be
   backward-compatible with the previous release (expand, then contract in a later deploy).
