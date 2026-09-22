# Curriculum

The technique curriculum, authored belt by belt in batches. This is the source text: it is
written and reviewed here, then seeded into the `Technique` table. Nothing here is live in the
app until it is seeded — see **Status** below.

One file per batch, numbered in authoring order, so a batch stays reviewable in a single
diff and the belt's shape is visible from the directory listing.

| Batch                                   | Techniques | File                                                                         |
| --------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| White Belt 01 — Escapes and Defenses    | 20         | [white-belt-01-escapes-defenses.md](white-belt-01-escapes-defenses.md)       |
| White Belt 02 — Guards and Sweeps       | 20         | [white-belt-02-guards-sweeps.md](white-belt-02-guards-sweeps.md)             |
| White Belt 03 — Passing and Top Control | 20         | [white-belt-03-passing-top-control.md](white-belt-03-passing-top-control.md) |
| White Belt 04 — Submissions             | 20         | [white-belt-04-submissions.md](white-belt-04-submissions.md)                 |
| White Belt 05 — Takedowns               | 20         | [white-belt-05-takedowns.md](white-belt-05-takedowns.md)                     |

## Record format

Each technique carries four authored fields. They are deliberately few: a white belt reading
a phone at the edge of the mat needs the shape of the movement and the one thing that makes it
work, not a paragraph.

- **Name** — how an instructor would say it, with the common alternate in parentheses.
- **Position** — where the technique starts, plus the `Position.slug` it maps to.
- **Steps** — three or four, imperative, one action each.
- **Golden rule** — the single detail that decides whether it works, or the safety line that
  keeps someone's elbow attached. Exactly one per technique. A list of five tips is not a
  golden rule.

## Mapping to the schema

`Technique` in [apps/api/prisma/schema.prisma](../../apps/api/prisma/schema.prisma):

| Authored field | Column         | Note                                                                                    |
| -------------- | -------------- | --------------------------------------------------------------------------------------- |
| Name           | `name`         |                                                                                         |
| Slug           | `slug`         | Unique across all belts, so it is prefixed by position where a bare name would collide. |
| Position       | `positionId`   | Resolved from `Position.slug`.                                                          |
| Steps          | `body`         | Markdown, as the column's own comment intends.                                          |
| Golden rule    | `keyDetails[]` | One entry. The technique screen renders this under "Key details".                       |
| —              | `type`         | Set per record; each batch file lists it.                                               |
| —              | `level`        | `FUNDAMENTAL` for all white belt material.                                              |
| —              | `ruleset`      | `BOTH` unless a technique is gi-dependent.                                              |

`commonMistakes[]` is left empty for now. It is a real field the technique screen renders, and
worth a later pass over each batch — but inventing mistakes to fill a column produces filler,
and filler is worse than an empty section.

`accessTier`, `status` and `publishedAt` are deliberately not set here. Which techniques are
free and which sit behind a tier is a product decision, not an authoring one; see
[docs/MONETIZATION.md](../MONETIZATION.md).

## Gaps the curriculum has surfaced

**There is no `DEFENSE` in `TechniqueType`.** Submission defenses are typed `ESCAPE`, which is
the closest fit and not a good one: escaping a pin and surviving a choke are different skills a
student will want to filter apart. Adding a `DEFENSE` member is a one-line enum change plus a
migration, worth doing before the catalog grows past the point where re-typing records is cheap.

**There is no `kesa-gatame` position.** The scarf hold escape is filed under `side-control`,
its nearest parent. The same will come up for other pins as the curriculum grows — if several
accumulate, add them to the `Position` seed rather than flattening them all into `side-control`.

**Some techniques already exist in the seed.** Five of the seed's six demonstration
techniques reappear in the curriculum. Each keeps its seeded slug, so an import updates the
existing row instead of adding a near-identical twin. Two of them disagree with the seed:

| Slug                               | Batch | Seed                  | Curriculum             |
| ---------------------------------- | ----- | --------------------- | ---------------------- |
| `back-escape-shoulder-walk`        | 01    | `INTERMEDIATE`, `PRO` | White belt fundamental |
| `scissor-sweep`                    | 02    | `FUNDAMENTAL`, `FREE` | Same                   |
| `knee-cut-pass`                    | 03    | `INTERMEDIATE`, `PRO` | White belt fundamental |
| `armbar-from-closed-guard`         | 04    | `FUNDAMENTAL`, `FREE` | Same                   |
| `triangle-choke-from-closed-guard` | 04    | `FUNDAMENTAL`, `FREE` | Same                   |

An import that overwrites fields would silently take the shoulder walk and the knee cut out of
the paid tier. So the import needs a rule for records that overlap the seed: either keep the
seed's level, tier and key details, or have someone decide per record. Check each new batch's
slugs against `TECHNIQUES` in the seed before importing it, and compare level and tier too,
not only the slug.

The sixth, `heel-hook-from-ashi-garami`, is `ADVANCED` and illegal for white belts under IBJJF
rules, so no white belt batch will include it.

## Status

Authored, not seeded. The seed in
[apps/api/prisma/seed.ts](../../apps/api/prisma/seed.ts) still carries its original six
demonstration techniques, so none of these batches appear in the app yet. Seeding is a separate
change, best made once enough batches exist to be worth the import path.
