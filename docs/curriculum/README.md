# Curriculum

The technique curriculum, authored belt by belt in batches. This is the source text: it is
written and reviewed here, then seeded into the `Technique` table. Nothing here is live in the
app until it is seeded — see **Status** below.

One file per batch, numbered in authoring order, so a batch stays reviewable in a single
diff and the belt's shape is visible from the directory listing.

| Batch                                | Techniques | File                                                                   |
| ------------------------------------ | ---------- | ---------------------------------------------------------------------- |
| White Belt 01 — Escapes and Defenses | 20         | [white-belt-01-escapes-defenses.md](white-belt-01-escapes-defenses.md) |
| White Belt 02 — Guards and Sweeps    | 20         | [white-belt-02-guards-sweeps.md](white-belt-02-guards-sweeps.md)       |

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
| —              | `type`         | `ESCAPE` for this whole batch.                                                          |
| —              | `level`        | `FUNDAMENTAL` for all white belt material.                                              |
| —              | `ruleset`      | `BOTH` unless a technique is gi-dependent.                                              |

`commonMistakes[]` is left empty for now. It is a real field the technique screen renders, and
worth a later pass over each batch — but inventing mistakes to fill a column produces filler,
and filler is worse than an empty section.

`accessTier`, `status` and `publishedAt` are deliberately not set here. Which techniques are
free and which sit behind a tier is a product decision, not an authoring one; see
[docs/MONETIZATION.md](../MONETIZATION.md).

## Two gaps this batch surfaced

**There is no `DEFENSE` in `TechniqueType`.** Submission defenses are typed `ESCAPE`, which is
the closest fit and not a good one: escaping a pin and surviving a choke are different skills a
student will want to filter apart. Adding a `DEFENSE` member is a one-line enum change plus a
migration, worth doing before the catalog grows past the point where re-typing records is cheap.

**There is no `kesa-gatame` position.** The scarf hold escape is filed under `side-control`,
its nearest parent. The same will come up for other pins as the curriculum grows — if several
accumulate, add them to the `Position` seed rather than flattening them all into `side-control`.

**One technique here already exists.** `back-escape-shoulder-walk` is one of the six
demonstration techniques in the seed, and batch 01 documents the same escape. It keeps the
seeded slug so an import updates that row instead of creating a near-identical twin. Expect
more of these as the curriculum grows over the demo content: check a new batch's slugs against
`TECHNIQUES` in the seed before importing it.

## Status

Authored, not seeded. The seed in
[apps/api/prisma/seed.ts](../../apps/api/prisma/seed.ts) still carries its original six
demonstration techniques, so none of this batch appears in the app yet. Seeding is a separate
change, best made once enough batches exist to be worth the import path.
