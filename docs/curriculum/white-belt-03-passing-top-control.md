# White Belt — Batch 03: Passing and Top Control

20 techniques from the top: opening the guard, passing it, and holding the positions you pass
into. Ten get you past the legs; ten keep you there once you arrive.

This batch is the other half of the first two. Batch 01 escapes these pins and batch 02 plays
these guards, so several golden rules here are the same principle seen from the top.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                                      | Type       | Position        | Slug                                 |
| --- | ---------------------------------------------- | ---------- | --------------- | ------------------------------------ |
| 1   | Closed Guard Posture (Top)                     | CONTROL    | closed-guard    | `closed-guard-posture-top`           |
| 2   | Standing Guard Break                           | PASS       | closed-guard    | `standing-guard-break`               |
| 3   | Kneeling Guard Break                           | PASS       | closed-guard    | `kneeling-guard-break`               |
| 4   | Toreando Pass (Bullfighter)                    | PASS       | open-guard      | `toreando-pass`                      |
| 5   | Double Under Pass                              | PASS       | open-guard      | `double-under-pass`                  |
| 6   | Over-Under Pass                                | PASS       | open-guard      | `over-under-pass`                    |
| 7   | Knee Cut Pass                                  | PASS       | half-guard      | `knee-cut-pass`                      |
| 8   | Half Guard Top — Crossface and Underhook       | CONTROL    | half-guard      | `half-guard-top-crossface-underhook` |
| 9   | Freeing the Trapped Leg                        | PASS       | half-guard      | `half-guard-free-the-leg`            |
| 10  | Butterfly Guard Pass (Flatten and Step Around) | PASS       | butterfly-guard | `butterfly-guard-pass`               |
| 11  | Side Control — Crossface and Underhook         | CONTROL    | side-control    | `side-control-crossface-underhook`   |
| 12  | Side Control — Stopping the Shrimp             | CONTROL    | side-control    | `side-control-stopping-the-shrimp`   |
| 13  | Knee on Belly                                  | CONTROL    | knee-on-belly   | `knee-on-belly`                      |
| 14  | Knee Slide to Mount                            | TRANSITION | side-control    | `knee-slide-to-mount`                |
| 15  | Low Mount Control                              | CONTROL    | mount           | `low-mount-control`                  |
| 16  | Climbing to High Mount                         | CONTROL    | mount           | `climbing-to-high-mount`             |
| 17  | Riding the Bridge                              | CONTROL    | mount           | `mount-riding-the-bridge`            |
| 18  | North-South Control                            | CONTROL    | north-south     | `north-south-control`                |
| 19  | Back Control — Seatbelt and Hooks              | CONTROL    | back-control    | `back-control-seatbelt-and-hooks`    |
| 20  | Taking the Back from Turtle                    | TRANSITION | turtle          | `back-take-from-turtle`              |

All 20 are `ruleset: BOTH`. All are `level: FUNDAMENTAL` in this batch, but #7 conflicts
with the seed; see the note on that record before importing.

---

## Opening and Passing the Guard

### 1. Closed Guard Posture (Top)

- **Position:** Closed guard, top — `closed-guard`
- **Type:** `CONTROL` · **Slug:** `closed-guard-posture-top`
- **Steps:**
  1. Sit your hips back toward your heels, spine tall, head up.
  2. Put both hands on their hips or belt line to pin them to the mat.
  3. Keep your elbows tight and inside your knees.
- **Golden rule:** Keep your spine tall and your hands on their hips. Every closed guard attack starts from broken posture, and reaching for their neck gives them your arm.

### 2. Standing Guard Break

- **Position:** Closed guard, top — `closed-guard`
- **Type:** `PASS` · **Slug:** `standing-guard-break`
- **Steps:**
  1. From good posture, keep one hand pinning their hips and the other on their chest or collar.
  2. Step up one foot at a time and stand up tall.
  3. Step one leg back and push down on their thigh until their ankles open.
  4. Control a leg straight away and start passing.
- **Golden rule:** Stand straight and balanced. Leaning forward pulls you into their attacks, and leaning back hands them the double ankle sweep.

### 3. Kneeling Guard Break

- **Position:** Closed guard, top — `closed-guard`
- **Type:** `PASS` · **Slug:** `kneeling-guard-break`
- **Steps:**
  1. Post one knee into their tailbone and step the other leg back at an angle for base.
  2. Pin both their hips to the mat with your hands.
  3. Sit back and push down on their inside thigh until their ankles open.
  4. Put a knee or elbow over their leg straight away so the guard cannot close again.
- **Golden rule:** Open it, then hold it open. The guard closes again in a heartbeat, so the moment the ankles part, put something in the gap.

### 4. Toreando Pass (Bullfighter)

- **Position:** Open guard, top — `open-guard`
- **Type:** `PASS` · **Slug:** `toreando-pass`
- **Steps:**
  1. Grip both their legs at the knees: pants in the gi, knees or ankles without it.
  2. Push the legs to one side and pin them to the mat.
  3. Circle around to the opposite side, staying low.
  4. Settle into side control, chest down, before you let go of the grips.
- **Golden rule:** Move your feet, not just your hands. Keep the legs pinned away while your body travels around them. Stall halfway and they re-guard.

### 5. Double Under Pass

- **Position:** Open guard, top — `open-guard`
- **Type:** `PASS` · **Slug:** `double-under-pass`
- **Steps:**
  1. Scoop both arms under their thighs.
  2. Lift their hips onto your thighs and stack them, driving their knees toward their face.
  3. Keep them stacked as you walk around to one side.
  4. Slide into side control.
- **Golden rule:** A stacked partner carries your weight on their neck. Build the pressure steadily, never drop it on them, and ease off the moment they tap.

### 6. Over-Under Pass

- **Position:** Open guard, top — `open-guard`
- **Type:** `PASS` · **Slug:** `over-under-pass`
- **Steps:**
  1. Underhook one of their legs and wrap your other arm over the top of the other leg, gripping the hip.
  2. Drive your shoulder forward to stack the underhooked leg and pin the other leg to the mat.
  3. Walk your hips around toward the pinned leg, keeping both legs locked in place.
  4. Settle into side control on that side.
- **Golden rule:** The pressure is the pass. Lift your hips and give them space, and they turn in and recover guard. Stay heavy through every step.

### 7. Knee Cut Pass

- **Position:** Half guard, top — `half-guard`
- **Type:** `PASS` · **Slug:** `knee-cut-pass`
- **Already in the seed, with different values.** The seed has this as `level: INTERMEDIATE`,
  `accessTier: PRO`, with three key details of its own. This batch teaches it as a white belt
  fundamental. Importing this record as written would demote paid content, so decide the level
  and tier before importing it.
- **Steps:**
  1. Win the crossface or the underhook on their far side first.
  2. Slide your near knee diagonally across their thigh toward the mat on the far side.
  3. Keep your other leg back and wide for base, with your weight on your knee and chest.
  4. Cut all the way through, clear your trailing leg, and settle into side control.
- **Golden rule:** Win the upper body before you cut. If you slice without a crossface or underhook, they take the underhook and your pass turns into their back take.

### 8. Half Guard Top — Crossface and Underhook

- **Position:** Half guard, top — `half-guard`
- **Type:** `CONTROL` · **Slug:** `half-guard-top-crossface-underhook`
- **Steps:**
  1. Drive your shoulder into their jaw with a crossface, turning their head away.
  2. Win the underhook on their far arm.
  3. Keep your hips low and heavy, with your free leg sprawled back.
  4. Flatten them to the mat before you work on freeing your leg.
- **Golden rule:** Flatten first, pass second. From their side, a half guard player has every sweep in batch 02. Flat on their back, they have none of them.

### 9. Freeing the Trapped Leg

- **Position:** Half guard, top — `half-guard`
- **Type:** `PASS` · **Slug:** `half-guard-free-the-leg`
- **Steps:**
  1. With them flattened under a crossface and underhook, turn your hips toward their feet.
  2. Use your free foot to push down on their top knee and pry their legs apart.
  3. Slide your trapped knee out and over their thigh.
  4. Pull your foot free and settle into side control or mount.
- **Golden rule:** Keep their upper body pinned while your legs work. When the crossface loosens, they turn in and get the knee shield back.

### 10. Butterfly Guard Pass (Flatten and Step Around)

- **Position:** Butterfly guard, top — `butterfly-guard`
- **Type:** `PASS` · **Slug:** `butterfly-guard-pass`
- **Steps:**
  1. Sprawl your hips back and drop your weight onto them so the hooks cannot lift you.
  2. Control an arm or their head to stop them sitting up.
  3. Push one of their knees down to the mat to take that hook away.
  4. Step around the pinned leg into side control.
- **Golden rule:** Don't let them sit up. Butterfly only works when they're upright and close, so put their shoulders on the mat and the hooks can't lift you.

---

## Holding Top Position

### 11. Side Control — Crossface and Underhook

- **Position:** Side control, top — `side-control`
- **Type:** `CONTROL` · **Slug:** `side-control-crossface-underhook`
- **Steps:**
  1. Put your chest on their chest, knees tight to their hip and shoulder.
  2. Crossface by driving your shoulder into their jaw so their face turns away from you.
  3. Underhook their far arm to stop them turning in.
  4. Keep your hips low and your toes on the mat, shifting your weight as they move.
- **Golden rule:** Turn their head away. The body follows the head, so someone who's crossfaced can't turn into you. Press with your shoulder, and don't grind a forearm across their face.

### 12. Side Control — Stopping the Shrimp

- **Position:** Side control, top — `side-control`
- **Type:** `CONTROL` · **Slug:** `side-control-stopping-the-shrimp`
- **Steps:**
  1. When they bridge or frame, sprawl your hips back and stay heavy instead of rising.
  2. Block their hip with your knee or hand as they try to shrimp.
  3. Follow their hips: step and settle again as they move.
- **Golden rule:** Block the hips, not the shoulders. Every escape in batch 01 is driven by the hips. Control those and their frames don't matter.

### 13. Knee on Belly

- **Position:** Knee on belly — `knee-on-belly`
- **Type:** `CONTROL` · **Slug:** `knee-on-belly`
- **Steps:**
  1. From side control, grip their far collar or shoulder and their near hip or belt.
  2. Pop up and put your near knee across their belly, shin diagonal, other leg out wide for base.
  3. Sit tall with your weight on the knee and ride their movement.
- **Golden rule:** The knee goes on the belly, never the sternum or ribs, and never drop onto it. Knee on belly can crack a rib, so in drilling, set the weight down gradually and let them breathe.

### 14. Knee Slide to Mount

- **Position:** Side control, top — `side-control`
- **Type:** `TRANSITION` · **Slug:** `knee-slide-to-mount`
- **Steps:**
  1. Clear their near arm, pinning it or pushing it above their head, so it can't block your knee.
  2. Slide your near knee across their stomach toward the mat on the far side.
  3. Post your hands for base and bring your foot over into mount.
- **Golden rule:** Clear their near elbow first. If that elbow is in front of your knee, it blocks the slide and they turn in.

### 15. Low Mount Control

- **Position:** Mount, top — `mount`
- **Type:** `CONTROL` · **Slug:** `low-mount-control`
- **Steps:**
  1. Keep your knees tight to their hips, feet hooked under their legs or tucked against their hips.
  2. Stay low with your chest on theirs, hands posted wide or controlling the head.
  3. Keep your weight on their hips and adjust as they bridge.
- **Golden rule:** Keep your weight on their hips, not your hands. With all your weight on your hands, you're set up for the upa from batch 01.

### 16. Climbing to High Mount

- **Position:** Mount, top — `mount`
- **Type:** `CONTROL` · **Slug:** `climbing-to-high-mount`
- **Steps:**
  1. Walk your knees up their body one at a time, toward their armpits.
  2. Use your hands to pry their elbows away from their ribs to make room for each knee.
  3. Sit tall once your knees reach their armpits, their arms trapped beneath your legs.
- **Golden rule:** Get the elbows off the ribs first. You can only climb where the elbows have moved away from the body, so pry the elbow before you step the knee up.

### 17. Riding the Bridge

- **Position:** Mount, top — `mount`
- **Type:** `CONTROL` · **Slug:** `mount-riding-the-bridge`
- **Steps:**
  1. As they bridge, post your hands out wide and keep your head up.
  2. Keep your hips heavy and ride the bridge, moving with them.
  3. If they trap an arm, pull it free or post wide on that side.
- **Golden rule:** Post wide and sit heavy. The upa needs your arm and leg trapped on the same side, and a wide post on that side stops it.

### 18. North-South Control

- **Position:** North-south, top — `north-south`
- **Type:** `CONTROL` · **Slug:** `north-south-control`
- **Steps:**
  1. From side control, walk your legs around their head, keeping your chest on theirs.
  2. Keep your chest on their sternum, hips low and knees spread wide.
  3. Control their arms by pinning them to their sides or overhooking them.
- **Golden rule:** Chest on chest, hips low. Lift your hips and they turn onto their side and escape, which is the north-south escape from batch 01.

### 19. Back Control — Seatbelt and Hooks

- **Position:** Back control, attacking — `back-control`
- **Type:** `CONTROL` · **Slug:** `back-control-seatbelt-and-hooks`
- **Steps:**
  1. Take the seatbelt grip: one arm over their shoulder, one under their armpit, hands clasped at their chest.
  2. Put both hooks in, feet inside their thighs, heels pointing in.
  3. Keep your chest pressed to their back and your head beside theirs.
- **Golden rule:** Never cross your feet. Crossed ankles in front of them give them an easy foot lock, so keep the hooks apart.

### 20. Taking the Back from Turtle

- **Position:** Turtle, top — `turtle`
- **Type:** `TRANSITION` · **Slug:** `back-take-from-turtle`
- **Steps:**
  1. Put your chest on their back and take a seatbelt grip.
  2. Put in the hook on your near side while keeping your chest pressed to them.
  3. Roll to your side, pulling them on top of you, and put in the second hook.
  4. Settle into back control with the seatbelt tight.
- **Golden rule:** Chest before hooks. If you reach for hooks with a gap between your chest and their back, they turn in or roll you off.
