# Monetization Architecture

Goal: revenue from **early access** and **premium drills/programs**, without letting a
patched client unlock anything.

## 1. Rule zero — the server owns entitlements

The app *asks* what the user can watch. It never *decides*. Every paid asset is behind a
short-lived signed playback token that the API only mints after checking the database.
A jailbroken device, a proxied response, or a forged receipt gains nothing.

```
purchase → store (Apple/Google/Stripe) → RevenueCat/Stripe webhook → API
        → Subscription/Purchase row → Entitlement rows → cached effective tier
```

## 2. Tiers

| Tier | Price (suggested) | What it unlocks |
|---|---|---|
| `FREE` | €0 | Fundamentals library, 3 lessons per program, training log, 1 preview clip per premium technique |
| `PRO` | €9.99/mo · €79.99/yr | Full technique library, all programs, offline downloads, coach notes, no ads |
| `ELITE` | €19.99/mo · €159.99/yr | Everything in PRO + **early access** to new drops, monthly live Q&A, personalized drill plans |
| `Program purchase` | €29–€99 one-off | Lifetime access to a single program (a specific coach's guard series) |
| `Academy plan` (B2B) | €4–6 per athlete/mo, billed to the gym via Stripe | Gym seats: every member of the academy inherits PRO while their seat is active |

Tiers are an ordered enum (`FREE < PRO < ELITE`). A comparison, not a set of flags —
this keeps gating logic to one `>=` and avoids the combinatorial mess flags create.

Annual is priced at ~8 months of monthly: it is the single biggest lever on LTV, and it
front-loads the cash you need for content production.

## 3. Early access — the mechanic

Every piece of content carries three time/tier fields:

| Field | Meaning |
|---|---|
| `accessTier` | Minimum tier to **play** it once published (`FREE`/`PRO`/`ELITE`) |
| `publishedAt` | When it becomes visible to everyone at/above `accessTier` |
| `earlyAccessFrom` + `earlyAccessTier` | Window during which only `>= earlyAccessTier` can see and play it |

A typical drop: `earlyAccessFrom = Oct 1`, `earlyAccessTier = ELITE`, `publishedAt = Oct 15`,
`accessTier = PRO`. ELITE members get two weeks head start; PRO members get it on the 15th;
FREE members see it locked with a 30-second preview.

Visibility and playability are separate, which is what makes the countdown possible. All of it
lives in `apps/api/src/entitlements/content-access.ts` so **no endpoint can forget it**:

```ts
// visible: announced to everyone, tier-independent
OR: [{ publishedAt: { lte: now } }, { earlyAccessFrom: { not: null, lte: now } }]

// playable: tier high enough AND (published, or high enough for the early window)
tierAtLeast(tier, accessTier) && (published || tierAtLeast(tier, earlyAccessTier))
```

An early-access window is therefore a **marketing** window: PRO members see the drop, read its
description, browse its curriculum, and get a date — they just cannot play it yet. Hiding it
from them instead would remove the only reason to upgrade to ELITE.

The app shows a countdown ("Unlocks in 6 days — or get it now with Elite") on early-access
items the user cannot yet play. Scarcity plus a visible date converts far better than a
generic paywall. The API distinguishes the two refusals so the app opens the right screen:
`UPGRADE_REQUIRED` (a paywall fixes it) versus `EARLY_ACCESS_ONLY` (carries `unlocksAt`).

## 4. Store rules you must design around

- **Digital content consumed inside the app must use Apple IAP / Google Play Billing.**
  Subscriptions, program unlocks, drill packs — all IAP. Commission is 30%, dropping to 15%
  after a subscriber's first year, or 15% flat under Apple's Small Business Program
  (< $1M/yr) and Google's equivalent.
- **Physical goods and in-person services are exempt** — mat fees, seminars, gym memberships,
  and gis can and should go through Stripe at ~3%. Structure the B2B "academy plan" as a
  web/Stripe purchase made by the gym owner, not an in-app purchase by an athlete.
- Store rules on external purchase links have been in flux across jurisdictions. **Re-read the
  current App Store Review Guidelines (§3.1) and Google Play Payments policy before you ship
  any link-out flow** — do not copy a blog post from last year.
- Offer a real free tier. An app that shows a paywall on launch gets rejected more often,
  reviews worse, and converts worse than one that earns the upgrade.

## 5. Implementation path

1. **RevenueCat** wraps StoreKit 2 and Play Billing. Define entitlements `pro` and `elite`
   in its dashboard and map every product/price to one. It gives you cross-platform
   subscription state, restore-purchases, grace periods, and billing-issue recovery for free —
   all of which are painful and easy to get wrong hand-rolled.
2. App calls `Purchases.purchase(pkg)` → RevenueCat validates the receipt with Apple/Google.
3. RevenueCat fires a **webhook** to `POST /billing/webhooks/revenuecat`
   (`Authorization` header checked against a shared secret; event `id` stored for idempotency).
4. The handler upserts `Subscription` and the matching `Entitlement` rows, then busts the
   Redis tier cache for that user.
5. The app refetches `GET /me/entitlements` and the UI unlocks. On cold start the app also
   calls `Purchases.syncPurchases()` so a purchase made on another device lands.

Stripe follows the same shape for web and gym plans:
`checkout.session.completed` / `customer.subscription.*` → signature-verified webhook →
same `Entitlement` table. **One entitlement table, many payment sources** — every gate in
the codebase reads only that table.

## 6. Anti-abuse

- Idempotency on every webhook (`processed_events` table keyed by provider event id).
- Signed playback URLs expire in ~2h and are bound to the user id; rotate the signing key quarterly.
- Cap concurrent playback sessions per account (e.g. 3) to stop shared logins from replacing sales.
- On `CANCELLATION` / `EXPIRATION` / `BILLING_ISSUE` events, downgrade at period end,
  not instantly — and mark the entitlement `gracePeriodEndsAt` so you don't burn a paying
  customer whose card just expired.
- Log every entitlement change to `AuditLog`. When a user emails "I paid and can't watch",
  you need to answer in 30 seconds.

## 7. Metrics that decide what to build next

Track in PostHog from day one: trial→paid conversion, D1/D7/D30 retention, lessons completed
per active user, paywall view→purchase by placement, churn by cohort, and revenue per coach
(so you know which creators to sign). Content production is your main cost — spend it on the
positions whose lessons actually get finished.
