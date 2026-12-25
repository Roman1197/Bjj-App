# Drill animations

`drills.json` holds every animated drill: every curriculum position, the techniques that have
a drill, and the exercises (warm-ups, mobility, solo movements, cooldowns). The app embeds it (as `DrillData.kt`) and draws it with Compose; `preview.mjs` draws
the same thing to a PNG so poses can be checked by eye first.

The people are drawn by `figure.mjs` (and its Kotlin twin, `shared/.../drills/Figures.kt`):
two players in gi around the skeleton in `pose.mjs`, with a jacket, lapel, belt and knot,
sleeves and trousers, hands, bare feet that sit flat on the mat, and a head in profile. Which
way each person faces is read from the body: knees bend toward the front of the thigh and
elbows toward the front of the forearm. So every bent joint has to bend the human way, and
`build.mjs` refuses a drill with a knee or elbow bent backward. Flip that limb's `bend`.

## Change or add a drill

```bash
node apps/kmp/drills/preview.mjs /tmp/drills.png scissor-sweep   # look at it (all drills if no id)
node apps/kmp/drills/build.mjs                                   # check it, embed it in the app
```

Commit `drills.json` together with the two files `build.mjs` writes (`DrillData.kt` and the
test fixture `DrillFixture.kt`). CI rebuilds them and fails if they differ, and unit tests check
the app's Kotlin poses land on exactly the points the preview drew, that everyone faces the same
way, and that each drill's first picture has the same shapes. Changing the look means changing
`figure.mjs` and `Figures.kt` together.

A technique drill shows on the technique's screen when its `id` is the technique's slug. An
exercise drill (`kind: exercise`) shows with an exercise, in the exercise library and while a
session runs it: each exercise in `docs/curriculum/drills` names its animation, and several
exercises can share one. It plays on a loop with no captions (the exercise's name and cues say it
in words), so its captions are notes for whoever edits the poses, not text the app translates.

## The pose format

Two people seen from the side: `a` is you (blue gi), `b` your partner (white gi). An exercise
can be solo: with no `b` in its base pose or any step, only you are drawn. The mat is at
y = 105; x grows to the right, y grows downward. Angles are degrees in the same screen terms:
0 points right, 90 down, -90 up.

Each person is:

| field | meaning |
| --- | --- |
| `hip` | `[x, y]` of the hips |
| `torso` | angle from hip to neck, or `neck: [x, y]` to aim it at a point |
| `head` | angle from neck to head |
| `armN`, `armF` | near and far arm: `[upper, fore]` angles, or `{ "to": [x, y], "bend": 1 }` to put the hand on a point |
| `legN`, `legF` | near and far leg, the same way (`to` is the foot) |

`bend` is the side the elbow or knee bends to (1 or -1); a bend that would push the joint
through the mat flips by itself. `front` (`"a"` or `"b"`) is whose body is nearer the viewer.

A step names a base pose from `poses` with `from` and lists only what changes. It needs a
`caption`, the instruction shown under the animation, and can add `arrows`: `[x1, y1, x2, y2]`
in red, for the direction of a push or a pull. The animation holds each step for 1.6 s and moves
between steps the way a body moves: hips first, arms and legs a beat later, the head last, in
0.6 to 1.4 s depending on how far everyone goes. While it plays, both people breathe.
