# Drill animations

`drills.json` holds every animated drill: the five core positions and the techniques that have
a drill. The app embeds it (as `DrillData.kt`) and draws it with Compose; `preview.mjs` draws
the same thing to a PNG so poses can be checked by eye first.

## Change or add a drill

```bash
node apps/kmp/drills/preview.mjs /tmp/drills.png scissor-sweep   # look at it (all drills if no id)
node apps/kmp/drills/build.mjs                                   # check it, embed it in the app
```

Commit `drills.json` together with the two files `build.mjs` writes (`DrillData.kt` and the
test fixture `DrillFixture.kt`). CI rebuilds them and fails if they differ, and a unit test
checks the app's Kotlin poses land on exactly the points the preview drew.

A technique drill shows on the technique's screen when its `id` is the technique's slug.

## The pose format

Two people seen from the side: `a` is you (blue gi), `b` your partner (white gi). The mat is at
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
in red, for the direction of a push or a pull. The animation moves between steps in 0.7 s and
holds each for 1.6 s.
