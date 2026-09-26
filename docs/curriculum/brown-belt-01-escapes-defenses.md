# Brown Belt — Batch 01: Escapes and Defenses

20 escapes and defenses. Most brown belts meet leg locks for the first time as legal attacks,
so half of this batch is leg lock defense. The rest covers the truck, crab ride, crucifix
and the back.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                  | Type    | Position     | Slug                            |
| --- | -------------------------- | ------- | ------------ | ------------------------------- |
| 1   | The Knee Line              | CONCEPT | open-guard   | `knee-line-principle`           |
| 2   | Outside Heel Hook Defense  | ESCAPE  | open-guard   | `outside-heel-hook-defense`     |
| 3   | Inside Heel Hook Defense   | ESCAPE  | open-guard   | `inside-heel-hook-defense`      |
| 4   | Saddle Escape              | ESCAPE  | open-guard   | `saddle-escape`                 |
| 5   | 50/50 Heel Hook Defense    | ESCAPE  | open-guard   | `fifty-fifty-heel-hook-defense` |
| 6   | Kneebar Defense            | ESCAPE  | open-guard   | `kneebar-defense`               |
| 7   | Toe Hold Defense           | ESCAPE  | open-guard   | `toe-hold-defense`              |
| 8   | Imanari Roll Defense       | ESCAPE  | standing     | `imanari-roll-defense`          |
| 9   | Calf Slicer Defense        | ESCAPE  | turtle       | `calf-slicer-defense`           |
| 10  | Twister Defense            | ESCAPE  | turtle       | `twister-defense`               |
| 11  | Truck Escape               | ESCAPE  | turtle       | `truck-escape`                  |
| 12  | Peruvian Necktie Defense   | ESCAPE  | turtle       | `peruvian-necktie-defense`      |
| 13  | Crab Ride Escape           | ESCAPE  | open-guard   | `crab-ride-escape`              |
| 14  | Berimbolo Defense          | ESCAPE  | de-la-riva   | `berimbolo-defense`             |
| 15  | Bicep Slicer Defense       | ESCAPE  | side-control | `bicep-slicer-defense`          |
| 16  | Buggy Choke Defense        | ESCAPE  | side-control | `buggy-choke-defense`           |
| 17  | Gift Wrap Escape           | ESCAPE  | mount        | `gift-wrap-escape`              |
| 18  | Arm Trap Back Escape       | ESCAPE  | back-control | `arm-trap-back-escape`          |
| 19  | Back Escape to Top         | ESCAPE  | back-control | `back-escape-to-top`            |
| 20  | Leg Drag Back Take Defense | ESCAPE  | open-guard   | `leg-drag-back-take-defense`    |

All 20 are `level: ADVANCED`. Types: 19 `ESCAPE`, 1 `CONCEPT`. All are `ruleset: BOTH`.

**Leg lock rules change at brown belt, and they depend on the ruleset.** IBJJF adult rules
reserve knee bars, toe holds, calf slicers and bicep slicers for the higher belt divisions,
and allow heel hooks and knee reaping only in no-gi, at brown and black. The exact belt
thresholds have changed over the years, and ADCC and submission-only rules differ again. So
the app should store legality per ruleset instead of hardcoding it, and anyone competing
should check the current rulebook. Heel hook records here are `NOGI` for that reason.

**Leg lock injuries often come without pain first.** Heel hooks in particular can tear knee
ligaments before the person being attacked feels anything worth tapping to. Every defense
below assumes you tap early when the position is lost.

---

## Leg Lock Defense

### 1. The Knee Line

- **Position:** Leg entanglements, defending — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `knee-line-principle`
- **Steps:**
  1. Find your knee relative to their hips. If their hips are past your knee, your leg is in danger.
  2. Keep your heel hidden while you work.
  3. Pull your knee back past their hip line before you try anything else.
- **Golden rule:** Clear the knee line first. Until your knee is out past their hips, every other escape is working against a heel hook that's still available.

### 2. Outside Heel Hook Defense

- **Position:** Outside ashi garami, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `outside-heel-hook-defense`
- **Steps:**
  1. Hide your heel: turn your foot so the heel stays away from their armpit and grip.
  2. Hand fight the gripping hand to stop them locking on the heel.
  3. Clear your knee line by pulling your knee out past their hips, then free the leg.
- **Golden rule:** Never spin blindly to escape. Turning without clearing the knee line can do the damage the heel hook would have done.

### 3. Inside Heel Hook Defense

- **Position:** Saddle, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `inside-heel-hook-defense`
- **Steps:**
  1. Hide your heel and grip their hands to stop the lock.
  2. Push their top leg off your thigh before they lock the triangle.
  3. If the lock is on and the rotation starts, tap.
- **Golden rule:** Tap early. The inside heel hook rotates the knee, and the ligaments give out before it hurts.

### 4. Saddle Escape

- **Position:** Saddle (inside sankaku), defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `saddle-escape`
- **Steps:**
  1. Stop the triangle closing: push their top leg off with your hands and keep your free foot on their hip.
  2. Pry their legs apart with your hands if they lock.
  3. Clear your knee line and pull the leg out.
- **Golden rule:** Stop it before it's closed. Getting out of a closed saddle is slow, and slow is when heel hooks happen.

### 5. 50/50 Heel Hook Defense

- **Position:** 50/50, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `fifty-fifty-heel-hook-defense`
- **Steps:**
  1. Hide your heel, keeping your foot tight to their body and out of their elbow.
  2. Control their foot to threaten them back.
  3. Free your leg by stepping out behind them.
- **Golden rule:** Hide your heel first. In 50/50 they can attack exactly what you can, so defense comes before offense.

### 6. Kneebar Defense

- **Position:** Leg entanglements, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `kneebar-defense`
- **Steps:**
  1. Keep your leg bent. A kneebar needs the leg straight.
  2. Pull your knee back past their hips while it is still bent.
  3. Grab their legs to stop them extending.
- **Golden rule:** Keep the leg bent. Once it is straight and pinned to their hips, tap.

### 7. Toe Hold Defense

- **Position:** Leg entanglements, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `toe-hold-defense`
- **Steps:**
  1. Hand fight the figure-four grip on your foot.
  2. Pull your toes back toward your shin to resist the bend the lock forces.
  3. Pull your foot out of the grip.
- **Golden rule:** Tap early. The toe hold loads the ankle and the knee at once.

### 8. Imanari Roll Defense

- **Position:** Standing, defending a rolling entry — `standing`
- **Type:** `ESCAPE` · **Slug:** `imanari-roll-defense`
- **Steps:**
  1. Step your lead leg back as they roll.
  2. Sprawl your hips back and down.
  3. Hide your heel if they catch a leg.
- **Golden rule:** Step back the moment they drop. The roll needs your lead leg to still be there when they land.

---

## Other Escapes and Defenses

### 9. Calf Slicer Defense

- **Position:** Truck or back, defending — `turtle`
- **Type:** `ESCAPE` · **Slug:** `calf-slicer-defense`
- **Steps:**
  1. Straighten your leg before they fold it over their shin.
  2. Pull your knee out past their shin.
  3. Tap if the fold is set.
- **Golden rule:** Keep the leg straight. The calf slicer needs the knee bent over a fulcrum.

### 10. Twister Defense

- **Position:** Truck, defending — `turtle`
- **Type:** `ESCAPE` · **Slug:** `twister-defense`
- **Steps:**
  1. Keep your far arm tight so they cannot trap it.
  2. Keep your chin tucked so they cannot pull your head to the side.
  3. Turn into them before they lock the truck.
- **Golden rule:** Tap early to twisters. They load the neck and spine, and there is little warning.

### 11. Truck Escape

- **Position:** Truck, defending — `turtle`
- **Type:** `ESCAPE` · **Slug:** `truck-escape`
- **Steps:**
  1. Keep them from sitting to their side next to your hips.
  2. Turn into them and get your hips away.
  3. Free your trapped leg.
- **Golden rule:** Turn into them. Staying turned away lets them sit to their side and lock the truck.

### 12. Peruvian Necktie Defense

- **Position:** Front headlock, defending — `turtle`
- **Type:** `ESCAPE` · **Slug:** `peruvian-necktie-defense`
- **Steps:**
  1. Keep your elbow tight to deny the feed under your arm.
  2. Don't stay turtled with your head low.
  3. Posture up before their legs come over your back.
- **Golden rule:** Get your head up. The Peruvian necktie needs your head down and still.

### 13. Crab Ride Escape

- **Position:** Crab ride, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `crab-ride-escape`
- **Steps:**
  1. Turn into them before the second hook settles.
  2. Sit down onto your hips.
  3. Square up to face them.
- **Golden rule:** Turn in early. The crab ride leads to the back, and the back is harder to escape.

### 14. Berimbolo Defense

- **Position:** De La Riva, top — `de-la-riva`
- **Type:** `ESCAPE` · **Slug:** `berimbolo-defense`
- **Steps:**
  1. Keep your hips back and square up as they invert.
  2. Step your hooked leg back to free it.
  3. Don't let them spin under your hips.
- **Golden rule:** Hips back. The berimbolo spins under your hips, and hips that stay back leave nothing to spin under.

### 15. Bicep Slicer Defense

- **Position:** Triangle or top position, defending — `side-control`
- **Type:** `ESCAPE` · **Slug:** `bicep-slicer-defense`
- **Steps:**
  1. Straighten your arm before they fold it over their shin or forearm.
  2. Pull your elbow out past the fulcrum.
  3. Tap if the fold is set.
- **Golden rule:** Keep the arm straight. The slicer needs it bent around something.

### 16. Buggy Choke Defense

- **Position:** Side control, top — `side-control`
- **Type:** `ESCAPE` · **Slug:** `buggy-choke-defense`
- **Steps:**
  1. Posture up and pull your head away from their arm.
  2. Keep their legs from triangling over their arm.
  3. Tap if it tightens.
- **Golden rule:** Keep your head away from their arm. The buggy needs your head close.

### 17. Gift Wrap Escape

- **Position:** Mount, bottom — `mount`
- **Type:** `ESCAPE` · **Slug:** `gift-wrap-escape`
- **Steps:**
  1. Pull the trapped arm back down before they take the back.
  2. Keep your elbows tight.
  3. Bridge to free the arm.
- **Golden rule:** Free the arm first. With the gift wrap on, the back is next.

### 18. Arm Trap Back Escape

- **Position:** Back control, defending — `back-control`
- **Type:** `ESCAPE` · **Slug:** `arm-trap-back-escape`
- **Steps:**
  1. Work to free the trapped arm first.
  2. Hand fight the choking arm with your free hand.
  3. Once the arm is free, escape as from ordinary back control.
- **Golden rule:** Free the arm, then escape. With one arm trapped, you have only one hand to defend the choke.

### 19. Back Escape to Top

- **Position:** Back control, defending — `back-control`
- **Type:** `ESCAPE` · **Slug:** `back-escape-to-top`
- **Steps:**
  1. When their hooks are weak or off-center, turn into them.
  2. Come up onto your knees facing them.
  3. Get to top position.
- **Golden rule:** Escape all the way to the top. Escaping to guard is fine; escaping to the top is better.

### 20. Leg Drag Back Take Defense

- **Position:** Leg drag, defending — `open-guard`
- **Type:** `ESCAPE` · **Slug:** `leg-drag-back-take-defense`
- **Steps:**
  1. Turn into them before the second hook goes in.
  2. Square up to face them.
  3. Recover guard.
- **Golden rule:** Turn in early. The leg drag gives up the back to people who wait.
