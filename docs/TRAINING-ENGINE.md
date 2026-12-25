# Training Engine

Milestones 1 and 2 of the "training companion" push: a library of timed exercises (warm-ups,
mobility, drills, situational sparring) and a session builder that turns a position or goal,
a belt and the time available into a structured session or a multi-week plan.

## What it is made of

| Piece                         | Where                                                                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| Exercise content (46 records) | [docs/curriculum/drills/exercises.md](curriculum/drills/exercises.md)                                    |
| Parser and importer           | `apps/api/prisma/curriculum/drills.ts`, run by `pnpm stack:curriculum`                                   |
| Tables                        | `TrainingDrill`, `DrillLink`, `TrainingPlan`, `PlanSession`, `PlanBlock` (migration `7_training_engine`) |
| Contract                      | `packages/shared/src/plans.ts`                                                                           |
| Generator                     | `apps/api/src/training/plan-generator.ts` (pure, tested in `plan-generator.spec.ts`)                     |
| Endpoints                     | `apps/api/src/training/training.controller.ts`                                                           |
| App                           | `apps/kmp/.../ui/screens/TrainingScreens.kt`; demo generator in `data/SessionGenerator.kt`               |

### Why exercises are not `Drill` rows

`Drill` (PR #5) is an **animation**: two posed figures per step, validated so the app can draw
them. Most warm-ups have no animation and never will. A `TrainingDrill` is a **timed exercise**:
work, rest, rounds, per side, cues. It points at an animation through `animationSlug` when one
exists (the situational rounds point at the position animations), and plays as caption + timer
when not. Keeping them apart means the admin's animation validator never rejects a warm-up.

## How a session is built

Every session runs in this order, and its blocks add up to the length asked for:

| Phase       | Partner session                                                                                                                 | Solo session                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Warm-up     | ~18% (3–15 min): exercises linked to the focus position, then its family, then general                                          | same                                                                                      |
| Technique   | whatever is left: 1 technique per ~6 minutes, up to 6, partners swap each round                                                 | up to 2 shadow-drilled techniques (escapes, guard, transitions only), then solo movements |
| Situational | ~30% (35–50% for competition prep, rising over the cycle): a sparring drill linked to the focus, or generic positional sparring | none                                                                                      |
| Cooldown    | 5 min in sessions of 45 min or more                                                                                             | ~12% mobility                                                                             |

Techniques are picked **first**, on the time the other phases nominally leave, so everything
around them can be chosen for them:

- The warm-up starts with exercises written for the picked techniques (an exercise's
  `Techniques:` list), then ones for the position, its family, and general ones.
- Partner sessions add one partner drill written for a picked technique to the technique
  phase, when there is time for it after four minutes per technique.
- Solo sessions fill their movement time with solo drills for the picked techniques first.
- Situational sparring prefers rounds written for the picked techniques too.

Technique picks:

- From the focus position first, then its family; for goals, by type (escapes, submissions) or
  family (takedown defense = standing).
- At the athlete's belt or below, plus at most **one** from the next belt as a stretch. Belt
  comes from the `<belt>-belt` tag the curriculum import adds, else from `level`.
- Favorites up, anything logged in the last 14 days down, anything already used in the same
  cycle down, and types spread out (a sweep, a submission, an escape — not three sweeps).
- Gi, no-gi or both, matching the session.
- A seed makes it repeatable: same seed and same library, same plan. "Shuffle" sends a new one.

Cycles: weeks × sessions per week. In a position cycle the days rotate attack → defense →
anything. Competition prep shifts time from drilling to live rounds week by week and tapers the
last week to about 70% length.

## Where the paywall sits

|                                                                    | FREE                                    | PRO | ELITE |
| ------------------------------------------------------------------ | --------------------------------------- | --- | ----- |
| Exercise library and the interval timer                            | ✓ (except items marked `PRO`)           | ✓   | ✓     |
| Generate and run single sessions                                   | ✓, unlimited                            | ✓   | ✓     |
| Higher-tier techniques inside a generated session                  | shown **locked**, at most 1 per session | ✓   | ✓     |
| Save a plan (`POST /plans`)                                        | —                                       | ✓   | ✓     |
| Multi-week cycles, competition prep (`POST /plans/cycle/generate`) | —                                       | ✓   | ✓     |

The three conversion moments, in the order a free user meets them:

1. **A locked technique inside a session they generated.** It is in _their_ plan, for _their_
   position; the banner says "1 technique in this session is Pro". One, never more, so the
   session still runs (the timer skips it with an unlock button).
2. **Save plan** after a good session.
3. **"4 weeks, 3 a week"** and competition prep in the builder, marked Pro.

Free single sessions stay unlimited on purpose: the habit has to form before anyone pays, and a
real free tier keeps store review simple (see MONETIZATION.md §"Offer a real free tier"). To cap
them later, add a counter in `PlansService.generateSession`; nothing else changes.

Gates use the existing machinery: `@RequiresTier('PRO')` with `EntitlementGuard` for whole
endpoints, `content-access.ts` (`isPlayable`) for single items. A lapsed subscriber can still
list, open, run and delete the plans they saved.

## Completing a session

`POST /plans/sessions/:id/complete` writes a `TrainingSession` (minutes, rounds = situational
rounds, entries = the techniques) and marks the plan session done, so plans feed the same stats
and week streak as a session logged by hand. A generated session that was never saved is logged
from the app through the existing `POST /training/sessions`.

## Not done yet

- Admin site: exercises are edited in the markdown and re-imported; there is no admin page yet.
- Coach plans: assigning a plan to athletes (`Assignment.planId`) is designed, not built.
- Sound and keep-screen-on for the timer need platform code (Android `FLAG_KEEP_SCREEN_ON`, iOS
  `isIdleTimerDisabled`); the timer shows a tip for now.
- Animations for solo exercises (one figure): exercises play as caption + timer.
