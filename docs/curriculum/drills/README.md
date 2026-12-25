# Exercises

Timed exercises for the session builder: warm-ups, mobility, solo movements, partner drills,
situational sparring and cooldowns. Seeded into the `TrainingDrill` table by the same command as
the techniques:

```bash
pnpm stack:curriculum            # or: pnpm --filter @bjj/api curriculum:import
```

`exercises.md` holds the general exercises; `position-<slug>.md` holds the warm-ups, drills and
sparring rounds for one position's techniques. Every `.md` file here except this one is read; slugs must be unique across them. New exercises
are published (or stay drafts with `--draft`); edits in the file overwrite the database, except
status, so an exercise archived in the database stays archived. See
[../../TRAINING-ENGINE.md](../../TRAINING-ENGINE.md) for how sessions use them.

## Record format

```markdown
### shrimp-up-the-mat

- **Name:** Shrimping Up the Mat
- **Category:** `WARMUP` · **Mode:** `SOLO` · **Ruleset:** `BOTH` · **Belt:** `WHITE` · **Tier:** `FREE`
- **Intensity:** 2
- **Timing:** 40s × 2, rest 20s
- **For:** `guard`, `side-control`, `mount`
- **Techniques:** `armbar-from-closed-guard`, `triangle-choke-from-closed-guard`
- **Animation:** `closed-guard`
- **Summary:** One line on what it is for.
- **Cues:**
  1. Short imperative cue.
  2. At least two.
```

| Field     | Values                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| Heading   | the slug, lowercase-kebab-case                                                                                |
| Category  | `WARMUP` `MOBILITY` `SOLO_MOVEMENT` `PARTNER_DRILL` `SITUATIONAL` `COOLDOWN`                                  |
| Mode      | `SOLO` or `PARTNER`. Situational sparring must be `PARTNER`. Solo sessions only use `SOLO`.                   |
| Ruleset   | `GI` `NOGI` `BOTH`                                                                                            |
| Belt      | the lowest belt it is for                                                                                     |
| Tier      | `FREE` `PRO` `ELITE`: who can open it                                                                         |
| Intensity | 1 easy · 2 moderate · 3 hard                                                                                  |
| Timing    | `<work>s × <rounds>`, optionally `per side` after the work and `, rest <n>s` at the end                       |
| For       | `anything`, or position slugs (`closed-guard`) and families (`guard` `top` `back` `standing`) it prepares for |
| Animation | the slug of a drill animation in `apps/kmp/drills/drills.json` to show while it runs                          |

Solo exercises use an exercise animation (`kind: exercise`, one person); several can share one
when it is the same movement, as the shrimping exercises share `shrimp-up-the-mat`. Partner
exercises show the technique they drill or, failing that, their position.

`drills.spec.ts` checks that every linked technique exists, that every exercise has an animation
the app has, and that every position has at least four exercises written for its techniques, one
of them a warm-up.

Keep enough `FREE`, `WHITE`-belt exercises in every category that a free white belt gets a
complete session; `drills.spec.ts` checks it.
