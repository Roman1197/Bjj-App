# ADR 0002 — Entitlements are resolved server-side, per request

**Status:** accepted · **Date:** 2026-09-19

## Context
Revenue depends on premium drills and early-access drops actually being locked. The client is
attacker-controlled: a patched binary, a proxy, or a replayed response can claim any tier.

We also need a refund, chargeback or cancellation to take effect quickly, and one user's
access can come from several sources (App Store subscription, Play subscription, Stripe,
a gym seat, a one-off program purchase, a staff grant).

## Decision
1. A single `Entitlement` table is the only thing any gate reads. Every payment source writes
   into it via a signature-verified, idempotent webhook.
2. The access JWT carries **no** entitlement claim — only `sub`, `role`, `jti`.
3. `EntitlementsService.summarize(userId)` resolves the effective tier per request, cached in
   Redis for 60 seconds and invalidated on every billing webhook.
4. Paid video is never reachable by URL: the API mints a ~2h signed playback token bound to
   the user, and only after the entitlement check passes.

## Consequences
- **Good:** a patched client gains nothing. The worst case is a UI that lies while the API
  still refuses to serve the video.
- **Good:** a refund re-locks content within a minute, with no token refresh needed.
- **Good:** one gate to audit, and one place to add a new payment source.
- **Bad:** one extra read per authenticated request. Mitigated by the Redis cache; the
  fallback path on a cache outage is Postgres, never "deny".
- **Bad:** more moving parts than a claim in the JWT. Accepted: a tier baked into a 15-minute
  token means a refunded user keeps access for up to 15 minutes, and a JWT can't be un-issued.
