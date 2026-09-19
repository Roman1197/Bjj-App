# Infrastructure

## Local
```bash
pnpm db:up                                   # postgres + redis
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
