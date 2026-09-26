# Brown Belt — Batch 02: Guards and Sweeps

20 guards, entries and sweeps built around leg entanglements, plus the concepts that make
a guard work against people who already know every individual sweep.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                      | Type       | Position        | Slug                             |
| --- | ------------------------------ | ---------- | --------------- | -------------------------------- |
| 1   | Outside Ashi Garami            | GUARD      | open-guard      | `outside-ashi-garami`            |
| 2   | The Saddle (Inside Sankaku)    | GUARD      | open-guard      | `saddle-inside-sankaku`          |
| 3   | Knee Shield to Ashi Entry      | TRANSITION | half-guard      | `knee-shield-to-ashi`            |
| 4   | Butterfly to Ashi Entry        | TRANSITION | butterfly-guard | `butterfly-to-ashi`              |
| 5   | Single Leg X to Saddle         | TRANSITION | open-guard      | `single-leg-x-to-saddle`         |
| 6   | K-Guard to Saddle              | TRANSITION | open-guard      | `k-guard-to-saddle`              |
| 7   | Imanari Roll                   | TRANSITION | standing        | `imanari-roll`                   |
| 8   | X-Guard to Ashi Garami         | TRANSITION | open-guard      | `x-guard-to-ashi`                |
| 9   | Deep X-Guard                   | GUARD      | open-guard      | `deep-x-guard`                   |
| 10  | Williams Guard                 | GUARD      | closed-guard    | `williams-guard`                 |
| 11  | Deep X Sweep                   | SWEEP      | open-guard      | `deep-x-sweep`                   |
| 12  | Ashi Garami Sweep              | SWEEP      | open-guard      | `ashi-garami-sweep`              |
| 13  | Dogfight Back Take             | TRANSITION | half-guard      | `dogfight-back-take`             |
| 14  | Baby Bolo                      | TRANSITION | half-guard      | `baby-bolo`                      |
| 15  | Waiter to Single Leg X         | TRANSITION | half-guard      | `waiter-to-single-leg-x`         |
| 16  | Seated Guard Snap Down         | TRANSITION | open-guard      | `seated-guard-snap-down`         |
| 17  | Kuzushi from Guard             | CONCEPT    | open-guard      | `kuzushi-from-guard`             |
| 18  | Sweep-Submission Dilemmas      | CONCEPT    | —               | `sweep-submission-dilemmas`      |
| 19  | Guard Recovery by Entanglement | CONCEPT    | open-guard      | `guard-recovery-by-entanglement` |
| 20  | Guard Layering                 | CONCEPT    | open-guard      | `guard-layering`                 |

All 20 are `level: ADVANCED`. Types: 10 `TRANSITION`, 4 `GUARD`, 4 `CONCEPT`, 2 `SWEEP`. All are `ruleset: BOTH`. #18 apply across positions, so they carry no `Position` (`positionId` is optional).

**Leg lock rules change at brown belt, and they depend on the ruleset.** IBJJF adult rules
reserve knee bars, toe holds, calf slicers and bicep slicers for the higher belt divisions,
and allow heel hooks and knee reaping only in no-gi, at brown and black. The exact belt
thresholds have changed over the years, and ADCC and submission-only rules differ again. So
the app should store legality per ruleset instead of hardcoding it, and anyone competing
should check the current rulebook. Heel hook records here are `NOGI` for that reason.

**None of the leg entanglement positions exist in the `Position` seed.** Outside ashi garami,
the saddle, deep X and the Williams guard are filed under their nearest parent. Each record
names the real position; see the README.

---

## Leg Entanglements

### 1. Outside Ashi Garami

- **Position:** Outside ashi garami, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `outside-ashi-garami`
- **Steps:**
  1. Put one leg between their legs and your other foot on their hip, with their leg trapped between yours.
  2. Keep their knee pinched between your thighs.
  3. Control their foot with your arms.
- **Golden rule:** Pinch the knee. A loose knee lets them step over and out.

### 2. The Saddle (Inside Sankaku)

- **Position:** Saddle, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `saddle-inside-sankaku`
- **Steps:**
  1. Trap their leg between yours with your top leg crossing over their thigh.
  2. Lock your feet, triangling their leg.
  3. Control their foot with your arms.
- **Golden rule:** The triangle is the control. Squeeze to hold the position, not to hurt.

### 3. Knee Shield to Ashi Entry

- **Position:** Half guard (knee shield), bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `knee-shield-to-ashi`
- **Steps:**
  1. From the knee shield, when they pressure forward, slide your shin under their leg.
  2. Swivel under them and trap the leg.
  3. Settle into outside ashi.
- **Golden rule:** Enter when they commit weight forward. A pressure passer gives you the leg by leaning on you.

### 4. Butterfly to Ashi Entry

- **Position:** Butterfly guard, seated — `butterfly-guard`
- **Type:** `TRANSITION` · **Slug:** `butterfly-to-ashi`
- **Steps:**
  1. Elevate one of their legs with a butterfly hook.
  2. Slide your hips under the lifted leg.
  3. Trap it between your legs in ashi garami.
- **Golden rule:** Lift first. You cannot trap a leg that still has their weight on it.

### 5. Single Leg X to Saddle

- **Position:** Single leg X, bottom — `open-guard`
- **Type:** `TRANSITION` · **Slug:** `single-leg-x-to-saddle`
- **Steps:**
  1. From single leg X, bring your outside leg across the front of their thigh.
  2. Swivel to the inside.
  3. Lock the triangle into the saddle.
- **Golden rule:** Move before they step over. Their step over single leg X is the moment the saddle entry closes.

### 6. K-Guard to Saddle

- **Position:** K-guard, bottom — `open-guard`
- **Type:** `TRANSITION` · **Slug:** `k-guard-to-saddle`
- **Steps:**
  1. From K-guard, thread your inside leg through.
  2. Bring your outside leg over their thigh.
  3. Lock the saddle.
- **Golden rule:** K-guard is a direct route to the saddle. Use it as one.

### 7. Imanari Roll

- **Position:** Standing, entering a leg entanglement — `standing`
- **Type:** `TRANSITION` · **Slug:** `imanari-roll`
- **Steps:**
  1. From standing, dive and roll across your shoulders toward their lead leg.
  2. Catch the leg between yours as you land.
  3. Settle into a leg entanglement.
- **Golden rule:** Roll on your shoulders. It is a forward roll into their legs, not a dive onto your head.

### 8. X-Guard to Ashi Garami

- **Position:** X-guard, bottom — `open-guard`
- **Type:** `TRANSITION` · **Slug:** `x-guard-to-ashi`
- **Steps:**
  1. From X-guard, take your top foot off their hip.
  2. Swing it around to trap their leg.
  3. Settle into ashi garami.
- **Golden rule:** X-guard and ashi share a leg. Moving between them is one foot changing place.

---

## Guards and Sweeps

### 9. Deep X-Guard

- **Position:** Deep X-guard, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `deep-x-guard`
- **Steps:**
  1. From deep half or butterfly, get your hips under them.
  2. Hook one leg deep between their legs and wrap the other around their leg.
  3. Control their far leg with your arm.
- **Golden rule:** Get deep. Deep X only works with your hips far under them.

### 10. Williams Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Type:** `GUARD` · **Slug:** `williams-guard`
- **Steps:**
  1. From closed guard, break their posture and trap one arm.
  2. Bring your leg over their shoulder.
  3. Grab your own shin to lock it in place.
- **Golden rule:** Only with the flexibility for it. Like rubber guard, forcing it hurts knees and hips.

### 11. Deep X Sweep

- **Position:** Deep X-guard, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `deep-x-sweep`
- **Steps:**
  1. From deep X, extend your legs to lift their leg.
  2. Pull their far leg in with your arm.
  3. Roll them over and come up on top.
- **Golden rule:** Lift and pull at once. They fall between the two.

### 12. Ashi Garami Sweep

- **Position:** Outside ashi garami, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `ashi-garami-sweep`
- **Steps:**
  1. From ashi, push their hip with your outside foot.
  2. As they fall back, technical stand up still holding the leg.
  3. Come up on top.
- **Golden rule:** Keep the leg as you stand. Holding it keeps the leg lock threat alive.

### 13. Dogfight Back Take

- **Position:** Half guard, the dogfight — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `dogfight-back-take`
- **Steps:**
  1. From the dogfight with the underhook, turn your head into their side.
  2. Climb your underhook arm up their back.
  3. Get behind them and take the back.
- **Golden rule:** Head tight, climb the underhook. The dogfight gives you the back when you win the head position.

### 14. Baby Bolo

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `baby-bolo`
- **Steps:**
  1. From half guard, when they pressure forward, invert under their hips.
  2. Spin under them, keeping hold of their leg.
  3. Come out behind them and take the back.
- **Golden rule:** Invert on your shoulders, not your neck, the same as the berimbolo.

### 15. Waiter to Single Leg X

- **Position:** Deep half guard, bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `waiter-to-single-leg-x`
- **Steps:**
  1. From the waiter position, lift their far leg.
  2. Swing under it into single leg X.
  3. Come up or attack the leg.
- **Golden rule:** The waiter lift puts the leg in the air. Get under it while it is there.

### 16. Seated Guard Snap Down

- **Position:** Seated guard, bottom — `open-guard`
- **Type:** `TRANSITION` · **Slug:** `seated-guard-snap-down`
- **Steps:**
  1. From seated guard, when they reach low, snap their head down.
  2. Come up onto your knees into a front headlock.
  3. Attack from the front headlock.
- **Golden rule:** A seated guard is a wrestling stance. When their head is low, take it.

---

## Guard Concepts

### 17. Kuzushi from Guard

- **Position:** Open guard, bottom — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `kuzushi-from-guard`
- **Steps:**
  1. Pull or push them until their weight is committed over one base point.
  2. Take away that base point: a foot, a knee or a posted hand.
  3. Sweep toward the base you took away.
- **Golden rule:** Off-balance first, sweep second. Sweeping someone who is balanced is just lifting them.

### 18. Sweep-Submission Dilemmas

- **Position:** Any guard, bottom — no position
- **Type:** `CONCEPT` · **Slug:** `sweep-submission-dilemmas`
- **Steps:**
  1. Pick one sweep and one submission from the same grips.
  2. Threaten one until they defend it.
  3. Their defense to the first is the entry to the second.
- **Golden rule:** Give them two problems with one grip. A single threat can be defended; a pair makes them choose.

### 19. Guard Recovery by Entanglement

- **Position:** Open guard, being passed — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `guard-recovery-by-entanglement`
- **Steps:**
  1. When they start to pass, look for a leg you can trap instead of a frame to rebuild.
  2. Enter the entanglement.
  3. Use the leg lock threat to stop the pass.
- **Golden rule:** A leg lock threat stops a pass faster than a frame does. Passers have to defend it before they can continue.

### 20. Guard Layering

- **Position:** Open guard, being passed — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `guard-layering`
- **Steps:**
  1. Treat your guard as layers: feet first, then knees, then frames, then turtle or inversion.
  2. When one layer is passed, move to the next one straight away.
  3. Rebuild the outer layers from the inner ones.
- **Golden rule:** Never have only one layer left. A guard that relies on its feet alone is passed as soon as the feet are.
