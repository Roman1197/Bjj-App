# Purple Belt — Batch 02: Guards and Sweeps

20 guards, sweeps and back takes: the lapel and inversion game, 50/50, the lockdown, and the
sweeps and back takes that come off them.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                             | Type       | Position        | Slug                         |
| --- | ------------------------------------- | ---------- | --------------- | ---------------------------- |
| 1   | Worm Guard                            | GUARD      | de-la-riva      | `worm-guard`                 |
| 2   | K-Guard                               | GUARD      | open-guard      | `k-guard`                    |
| 3   | Fifty-Fifty Guard                     | GUARD      | open-guard      | `fifty-fifty-guard`          |
| 4   | Rubber Guard                          | GUARD      | closed-guard    | `rubber-guard`               |
| 5   | Spider-Lasso Guard                    | GUARD      | open-guard      | `spider-lasso-guard`         |
| 6   | Octopus Guard                         | GUARD      | half-guard      | `octopus-guard`              |
| 7   | Lockdown                              | GUARD      | half-guard      | `lockdown`                   |
| 8   | Reverse De La Riva Entry vs. Knee Cut | GUARD      | de-la-riva      | `reverse-de-la-riva-entry`   |
| 9   | Butterfly to Single Leg X             | TRANSITION | butterfly-guard | `butterfly-to-single-leg-x`  |
| 10  | Berimbolo                             | TRANSITION | de-la-riva      | `berimbolo`                  |
| 11  | Kiss of the Dragon                    | TRANSITION | de-la-riva      | `kiss-of-the-dragon`         |
| 12  | Electric Chair Sweep                  | SWEEP      | half-guard      | `electric-chair-sweep`       |
| 13  | Octopus Back Take                     | TRANSITION | half-guard      | `octopus-back-take`          |
| 14  | Butterfly Sumi Gaeshi                 | SWEEP      | butterfly-guard | `butterfly-sumi-gaeshi`      |
| 15  | Seated Collar Drag                    | TRANSITION | open-guard      | `seated-collar-drag`         |
| 16  | Deep Half Back Door                   | TRANSITION | half-guard      | `deep-half-back-door`        |
| 17  | Omoplata Sweep                        | SWEEP      | closed-guard    | `omoplata-sweep`             |
| 18  | Triangle Sweep                        | SWEEP      | closed-guard    | `triangle-sweep`             |
| 19  | Kimura Grip Back Take                 | TRANSITION | half-guard      | `kimura-grip-back-take`      |
| 20  | Seated Arm Drag to Single Leg         | TRANSITION | open-guard      | `seated-arm-drag-single-leg` |

All 20 are `level: INTERMEDIATE`. Types: 8 `GUARD`, 8 `TRANSITION`, 4 `SWEEP`. All are `ruleset: BOTH` except #1, #5, #15 (`GI`).

**Most of these positions are missing from the `Position` seed.** Worm guard, K-guard, 50/50,
rubber guard, spider-lasso, the lockdown and the octopus guard are filed under their nearest
parent. Each record names the real position; see the README.

**Rubber guard is hard on knees and hips.** Only play it with the flexibility it needs, and never
force a leg into position.

---

## Guards

### 1. Worm Guard

- **Position:** Worm guard (lapel), bottom — `de-la-riva` · **Ruleset:** `GI`
- **Type:** `GUARD` · **Slug:** `worm-guard`
- **Steps:**
  1. Pull their lapel free and thread it around their lead leg.
  2. Grip the lapel on the far side so it binds the leg.
  3. Keep your other foot on their hip.
- **Golden rule:** The lapel holds the leg so your hands don't have to. Let the lapel slip and it is an ordinary De La Riva.

### 2. K-Guard

- **Position:** K-guard, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `k-guard`
- **Steps:**
  1. From open guard, sit to an angle facing one of their legs.
  2. Thread your inside leg between their legs, your foot behind their far thigh.
  3. Keep your outside foot on their near hip and grip the near leg.
- **Golden rule:** K-guard is an entry, not a destination. Stay in it and they pass; use it to get to the legs or the back.

### 3. Fifty-Fifty Guard

- **Position:** 50/50, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `fifty-fifty-guard`
- **Steps:**
  1. Tangle your legs so each of you has one leg between the other's.
  2. Lock your legs around their leg.
  3. Hug their foot to your chest.
- **Golden rule:** Hide your own heel. 50/50 is symmetrical, so anything you can attack, they can attack too.

### 4. Rubber Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Type:** `GUARD` · **Slug:** `rubber-guard`
- **Steps:**
  1. From closed guard, break their posture and bring one leg high across their back.
  2. Hold your own shin or ankle with your hand to keep it there.
  3. Use the leg to stop them posturing up.
- **Golden rule:** Only with the flexibility for it. Forced rubber guard hurts knees and hips, yours first.

### 5. Spider-Lasso Guard

- **Position:** Spider-lasso, bottom — `open-guard` · **Ruleset:** `GI`
- **Type:** `GUARD` · **Slug:** `spider-lasso-guard`
- **Steps:**
  1. Lasso one of their arms with your leg, gripping that sleeve.
  2. Put your other foot in the biceps of the other arm, gripping that sleeve too.
  3. Use the two arms against each other to break their balance.
- **Golden rule:** Two different controls on two arms. When they deal with one, the other is still working.

### 6. Octopus Guard

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `GUARD` · **Slug:** `octopus-guard`
- **Steps:**
  1. From half guard, turn onto your side facing their hip.
  2. Reach your far arm across their back, over the top of their shoulder.
  3. Use that arm to pull yourself up to their side.
- **Golden rule:** Get your head out from under them first. The octopus only works once your head is beside their hip.

### 7. Lockdown

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `GUARD` · **Slug:** `lockdown`
- **Steps:**
  1. From half guard, triangle your legs around their trapped leg.
  2. Straighten your legs to stretch their leg back.
  3. Keep an underhook or double underhooks on their upper body.
- **Golden rule:** Stretch them to stop their pressure. A stretched leg cannot drive weight into you.

### 8. Reverse De La Riva Entry vs. Knee Cut

- **Position:** Half guard, bottom — `de-la-riva`
- **Type:** `GUARD` · **Slug:** `reverse-de-la-riva-entry`
- **Steps:**
  1. As they start to knee cut, turn onto your side facing their knee.
  2. Thread your inside leg around their cutting leg into reverse De La Riva.
  3. Grip their heel before they can drive the knee through.
- **Golden rule:** Get in before the knee reaches the mat. Once it lands, the knee cut is already past your legs.

### 9. Butterfly to Single Leg X

- **Position:** Butterfly guard, seated — `butterfly-guard`
- **Type:** `TRANSITION` · **Slug:** `butterfly-to-single-leg-x`
- **Steps:**
  1. Lift one of their legs with a butterfly hook.
  2. Slide under it and hug the leg.
  3. Put your feet into single leg X.
- **Golden rule:** Lift first. Enter single leg X under a leg that still has their weight on it and you get squashed.

---

## Sweeps and Back Takes

### 10. Berimbolo

- **Position:** De La Riva, bottom — `de-la-riva`
- **Type:** `TRANSITION` · **Slug:** `berimbolo`
- **Steps:**
  1. From De La Riva, grip their belt or far pant leg.
  2. Invert, rolling onto your shoulders and keeping the De La Riva hook.
  3. Spin underneath them and come out behind them to take the back.
- **Golden rule:** Invert on your shoulders, not your neck. If the roll loads your neck, stop and reset rather than forcing it.

### 11. Kiss of the Dragon

- **Position:** Reverse De La Riva, bottom — `de-la-riva`
- **Type:** `TRANSITION` · **Slug:** `kiss-of-the-dragon`
- **Steps:**
  1. From reverse De La Riva, invert and roll underneath them, between their legs.
  2. Keep hold of their leg as you roll.
  3. Come out behind them and take the back.
- **Golden rule:** Tuck your chin and roll on your shoulders. The roll goes between their legs, not onto your head.

### 12. Electric Chair Sweep

- **Position:** Lockdown, bottom — `half-guard`
- **Type:** `SWEEP` · **Slug:** `electric-chair-sweep`
- **Steps:**
  1. Keep the lockdown and get underneath with an underhook on their free leg.
  2. Lift that leg high as you stretch the lockdown.
  3. As they fall back, come up on top.
- **Golden rule:** This stretches the groin hard. Apply it gradually and release the moment they tap.

### 13. Octopus Back Take

- **Position:** Octopus guard, bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `octopus-back-take`
- **Steps:**
  1. From the octopus guard, come up onto your elbow, then your hand.
  2. Drive into them with the arm across their back.
  3. Take their back or come up on top.
- **Golden rule:** Come up before they react. The octopus works because they are still busy trying to crossface a player who has already left.

### 14. Butterfly Sumi Gaeshi

- **Position:** Butterfly guard, seated — `butterfly-guard`
- **Type:** `SWEEP` · **Slug:** `butterfly-sumi-gaeshi`
- **Steps:**
  1. Get an underhook and grip around their back.
  2. Fall back, lifting with your butterfly hook.
  3. Throw them over and to the side, and follow to the top.
- **Golden rule:** Pull them onto you before you fall. Fall back without them and you are just lying down.

### 15. Seated Collar Drag

- **Position:** Seated guard, bottom — `open-guard` · **Ruleset:** `GI`
- **Type:** `TRANSITION` · **Slug:** `seated-collar-drag`
- **Steps:**
  1. From seated guard, grip their collar behind the neck.
  2. Pull their head down and shift your hips out to the side.
  3. Get behind them and take the back.
- **Golden rule:** Move your hips out as you pull. The drag pulls them forward; your hips need to be out of the way.

### 16. Deep Half Back Door

- **Position:** Deep half guard, bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `deep-half-back-door`
- **Steps:**
  1. From deep half, walk your legs out behind their hips.
  2. Come out behind them, still holding the leg.
  3. Take the back or come up on top.
- **Golden rule:** Walk out while they are focused on your head. Your legs leave by the back door while they defend the front.

### 17. Omoplata Sweep

- **Position:** Closed guard, bottom — `closed-guard`
- **Type:** `SWEEP` · **Slug:** `omoplata-sweep`
- **Steps:**
  1. When they posture against your omoplata, sit up and grab their far hip.
  2. Drive forward into them.
  3. As they roll to relieve the shoulder, come up on top.
- **Golden rule:** If they roll out of the omoplata, you sweep. Either they tap or you end up on top.

### 18. Triangle Sweep

- **Position:** Closed guard, bottom — `closed-guard`
- **Type:** `SWEEP` · **Slug:** `triangle-sweep`
- **Steps:**
  1. Keep the triangle locked as they posture or stand.
  2. Grab the leg on their trapped-arm side.
  3. Roll them over that side and come up in mount with the triangle still on.
- **Golden rule:** The trapped arm cannot post. Roll them toward it and keep the lock through the roll.

### 19. Kimura Grip Back Take

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `TRANSITION` · **Slug:** `kimura-grip-back-take`
- **Steps:**
  1. From half guard, catch the kimura grip on their posted arm.
  2. Sit up and use the grip to pull the arm across their back.
  3. Climb behind them and take the back.
- **Golden rule:** The grip controls their shoulder, and their shoulder controls where they can turn.

### 20. Seated Arm Drag to Single Leg

- **Position:** Seated guard, bottom — `open-guard`
- **Type:** `TRANSITION` · **Slug:** `seated-arm-drag-single-leg`
- **Steps:**
  1. From seated guard, drag one of their arms across.
  2. Come up onto your knee on that side.
  3. Take the single leg and finish it.
- **Golden rule:** Come up with the drag. Sit still after the drag and they re-square before you move.
