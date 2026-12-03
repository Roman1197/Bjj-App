# Build Order

Each phase ends with something installable and testable by real training partners.
Do not start a phase before the previous one is in someone else's hands.

## Phase 0 — Foundation (week 0–1)
Monorepo, CI, Postgres + Prisma migrations, health endpoint, Expo app booting against the API,
Sentry on both sides, one seeded technique end-to-end.
**Done when:** a teammate clones, runs `pnpm db:up && pnpm dev`, and sees a real video play.

## Phase 1 — The spine (weeks 1–3)
Auth (email + Apple + Google), profile with belt/stripes, technique catalog with
position/type/gi filters and search, technique detail with video, related-technique graph.
**Done when:** 20 people from your gym use it during a week of training without hand-holding.

## Phase 2 — Retention (weeks 4–6)
Favorites and collections, private notes per technique, training log with streaks,
push reminders, "continue watching", weekly recap.
**Why before money:** you cannot sell a subscription to an app people open twice.
**Done when:** D7 retention > 25% on the test group.

## Phase 3 — Money (weeks 7–9)
Programs (course → modules → lessons) with enrollment and progress, RevenueCat integration,
entitlement service + gating guard, paywall screens, **early access windows**, free previews,
restore purchases, receipt webhooks.
**Done when:** a real card is charged in TestFlight sandbox *and* a refund correctly re-locks content.

## Phase 4 — Coaches & academies (weeks 10–13)
Academy creation, invite codes, roster, coach upload flow (direct-to-Stream), assignments
with due dates, per-athlete progress dashboard, attendance, gym seat plans via Stripe.
**Why it matters:** one coach brings 40 athletes. B2B seats are the cheapest acquisition you have.

## Phase 5 — Depth (ongoing)
Offline downloads, competition-prep timelines, technique-graph "what beats this" explorer,
video upload from athletes for coach feedback, Apple Watch round timer, live Q&A for ELITE,
Meilisearch when catalog > 2k items, localization (pt-BR first — it's BJJ).

## Training companion (in progress)
Warm-up and drill library with an interval timer, and a session builder: position or goal,
belt and time in, warm-up → techniques → positional sparring out. Free single sessions; saved
plans, multi-week cycles and competition prep are Pro. See [TRAINING-ENGINE.md](TRAINING-ENGINE.md).
Next: favorites, notes and collections in the app (tables exist, no endpoints yet), then the
"what beats this" explorer, which first needs the curriculum to fill `TechniqueRelation`.

## Non-goals for v1
A social feed, DMs, live streaming, an Android TV app, AI technique recognition from video.
Each is a product of its own; none of them makes the first 100 subscribers pay.

## Content strategy (the real bottleneck)
The code is 30% of this app. Budget for: a fixed camera setup, one filming day per month,
consistent naming/taxonomy, and 2–3 signed coaches with revenue share. Ship 80 well-tagged
techniques rather than 400 unlabeled clips — searchability is what people pay for.
