# Brown Belt — Batch 04: Submissions

20 submissions and finishing concepts: the leg locks that become legal at brown, the slicers
and the twister, and the chains that turn a submission attempt into a finish.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                           | Type       | Position     | Slug                            |
| --- | ----------------------------------- | ---------- | ------------ | ------------------------------- |
| 1   | Straight Kneebar                    | SUBMISSION | open-guard   | `straight-kneebar`              |
| 2   | Kneebar from Top Half Guard         | SUBMISSION | half-guard   | `kneebar-from-top-half-guard`   |
| 3   | Kneebar from Leg Drag               | SUBMISSION | open-guard   | `kneebar-from-leg-drag`         |
| 4   | Kneebar from Crab Ride              | SUBMISSION | open-guard   | `kneebar-from-crab-ride`        |
| 5   | Toe Hold                            | SUBMISSION | open-guard   | `toe-hold`                      |
| 6   | Toe Hold from Top Half Guard        | SUBMISSION | half-guard   | `toe-hold-from-top-half-guard`  |
| 7   | Outside Heel Hook                   | SUBMISSION | open-guard   | `heel-hook-from-ashi-garami`    |
| 8   | Inside Heel Hook                    | SUBMISSION | open-guard   | `inside-heel-hook`              |
| 9   | Heel Hook from 50/50                | SUBMISSION | open-guard   | `heel-hook-from-fifty-fifty`    |
| 10  | Calf Slicer from the Truck          | SUBMISSION | turtle       | `calf-slicer-from-truck`        |
| 11  | Calf Slicer from Back Control       | SUBMISSION | back-control | `calf-slicer-from-back`         |
| 12  | Twister                             | SUBMISSION | turtle       | `twister`                       |
| 13  | Bicep Slicer from Triangle          | SUBMISSION | closed-guard | `bicep-slicer-from-triangle`    |
| 14  | Mounted Crucifix Armlock            | SUBMISSION | mount        | `mounted-crucifix-armlock`      |
| 15  | Arm-Trap Rear Naked Choke           | SUBMISSION | back-control | `arm-trap-rear-naked-choke`     |
| 16  | Loop Choke from Turtle              | SUBMISSION | turtle       | `loop-choke-from-turtle`        |
| 17  | Ten-Finger Guillotine               | SUBMISSION | standing     | `ten-finger-guillotine`         |
| 18  | Leg Lock Chain: Kneebar to Toe Hold | CONCEPT    | open-guard   | `kneebar-to-toe-hold-chain`     |
| 19  | Heel Hook Finishing Mechanics       | CONCEPT    | open-guard   | `heel-hook-finishing-mechanics` |
| 20  | Triangle Finishes                   | CONCEPT    | closed-guard | `triangle-finishes`             |

All 20 are `level: ADVANCED`. Types: 17 `SUBMISSION`, 3 `CONCEPT`. All are `ruleset: BOTH` except #7, #8, #9, #19 (`NOGI`); #16 (`GI`).

**Leg lock rules change at brown belt, and they depend on the ruleset.** IBJJF adult rules
reserve knee bars, toe holds, calf slicers and bicep slicers for the higher belt divisions,
and allow heel hooks and knee reaping only in no-gi, at brown and black. The exact belt
thresholds have changed over the years, and ADCC and submission-only rules differ again. So
the app should store legality per ruleset instead of hardcoding it, and anyone competing
should check the current rulebook. Heel hook records here are `NOGI` for that reason.

**The twister is illegal under IBJJF rules.** It's a spinal lock without a choke. It belongs
to submission-only and ADCC-style rulesets, which is why record #12 notes it.

**Finish every leg lock slowly.** Knees and ankles don't warn the way elbows do. In training,
apply a leg lock to the point of control and let your partner tap.

---

## Leg Locks

### 1. Straight Kneebar

- **Position:** Outside ashi garami, bottom — `open-guard`
- **Type:** `SUBMISSION` · **Slug:** `straight-kneebar`
- **Steps:**
  1. From ashi, hug their leg with their knee against your hips.
  2. Point their toes up and clamp the leg to your chest.
  3. Extend your hips slowly to straighten the knee.
- **Golden rule:** Their knee goes past your hips. With the kneecap above your hips there's no lever.

### 2. Kneebar from Top Half Guard

- **Position:** Half guard, top — `half-guard`
- **Type:** `SUBMISSION` · **Slug:** `kneebar-from-top-half-guard`
- **Steps:**
  1. From top half guard, turn toward their feet and hug their trapped leg.
  2. Roll or sit to your side with the leg.
  3. Extend your hips to finish.
- **Golden rule:** Keep hold of the leg through the turn. Let it go and they recover guard.

### 3. Kneebar from Leg Drag

- **Position:** Leg drag, top — `open-guard`
- **Type:** `SUBMISSION` · **Slug:** `kneebar-from-leg-drag`
- **Steps:**
  1. From the leg drag, hug their dragged leg.
  2. Sit to your side and trap it between your legs.
  3. Extend your hips to finish.
- **Golden rule:** The leg drag already controls the leg. The kneebar is one step further.

### 4. Kneebar from Crab Ride

- **Position:** Crab ride, top — `open-guard`
- **Type:** `SUBMISSION` · **Slug:** `kneebar-from-crab-ride`
- **Steps:**
  1. From the crab ride, hug one of their legs.
  2. Sit back and trap it between your legs.
  3. Extend your hips to finish.
- **Golden rule:** The crab ride puts their legs in front of you. Take one.

### 5. Toe Hold

- **Position:** Leg entanglements, bottom — `open-guard`
- **Type:** `SUBMISSION` · **Slug:** `toe-hold`
- **Steps:**
  1. Grip the top of their foot with your hand.
  2. Lock a figure-four with your other arm under their ankle.
  3. Rotate the foot inward slowly.
- **Golden rule:** Rotate slowly. The toe hold loads the ankle and the knee, and both give out quietly.

### 6. Toe Hold from Top Half Guard

- **Position:** Half guard, top — `half-guard`
- **Type:** `SUBMISSION` · **Slug:** `toe-hold-from-top-half-guard`
- **Steps:**
  1. From top half guard, reach back and grip their trapped foot.
  2. Lock the figure-four.
  3. Rotate slowly.
- **Golden rule:** Their trapped foot is right there. Take it while they're busy defending the pass.

### 7. Outside Heel Hook

- **Position:** Outside ashi garami, bottom — `open-guard` · **Ruleset:** `NOGI`
- **Type:** `SUBMISSION` · **Slug:** `heel-hook-from-ashi-garami`
- **Already in the seed, with one different value.** The seed has this as `ADVANCED`, which matches brown belt, and `ELITE`. It doesn't set a ruleset, so it defaults to `BOTH`. Heel hooks are legal only in no-gi under IBJJF, so this record is `NOGI`. An import that overwrites fields would change the seed's ruleset, which is correct here, but it should be a decision rather than a side effect.
- **Steps:**
  1. From outside ashi, trap their heel in the crook of your elbow.
  2. Control the knee line by keeping their knee pinched between your thighs.
  3. Rotate your body slowly, turning the heel.
- **Golden rule:** Control the knee line before you touch the heel, and rotate slowly. This is the most dangerous lock in the curriculum in training.

### 8. Inside Heel Hook

- **Position:** Saddle, bottom — `open-guard` · **Ruleset:** `NOGI`
- **Type:** `SUBMISSION` · **Slug:** `inside-heel-hook`
- **Steps:**
  1. From the saddle, trap their heel in the crook of your elbow.
  2. Keep the saddle triangle locked.
  3. Rotate slowly.
- **Golden rule:** Rotate slowly and release on the tap. Inside heel hooks tear knee ligaments before they hurt.

### 9. Heel Hook from 50/50

- **Position:** 50/50, bottom — `open-guard` · **Ruleset:** `NOGI`
- **Type:** `SUBMISSION` · **Slug:** `heel-hook-from-fifty-fifty`
- **Steps:**
  1. From 50/50, hide your own heel.
  2. Trap their heel in the crook of your elbow.
  3. Rotate slowly.
- **Golden rule:** Hide your heel while you finish. In 50/50 they can hook you as easily as you hook them.

### 10. Calf Slicer from the Truck

- **Position:** Truck, top — `turtle`
- **Type:** `SUBMISSION` · **Slug:** `calf-slicer-from-truck`
- **Steps:**
  1. From the truck, keep their leg trapped.
  2. Put your shin behind their knee as a fulcrum.
  3. Fold their leg over the shin slowly.
- **Golden rule:** Fold slowly. Calf slicers damage the knee as well as the calf.

### 11. Calf Slicer from Back Control

- **Position:** Back control, attacking — `back-control`
- **Type:** `SUBMISSION` · **Slug:** `calf-slicer-from-back`
- **Steps:**
  1. From the back, trap one of their legs with your leg.
  2. Put your shin behind their knee.
  3. Fold their leg over it slowly.
- **Golden rule:** Fold slowly, same as from the truck.

---

## Upper Body

### 12. Twister

- **Position:** Truck, top — `turtle`
- **Type:** `SUBMISSION` · **Slug:** `twister`
- **Steps:**
  1. From the truck, trap their far arm and control their head.
  2. Control their head and bend their neck slowly to the side.
  3. Apply slowly.
- **Golden rule:** Apply slowly and release on the tap. The twister loads the neck and spine. It is illegal under IBJJF rules.

### 13. Bicep Slicer from Triangle

- **Position:** Triangle, bottom — `closed-guard`
- **Type:** `SUBMISSION` · **Slug:** `bicep-slicer-from-triangle`
- **Steps:**
  1. When they defend the triangle, their trapped arm bends.
  2. Put your shin in the crook of their elbow as a fulcrum.
  3. Fold the arm over it slowly.
- **Golden rule:** Fold slowly. Bicep slicers can tear the biceps tendon.

### 14. Mounted Crucifix Armlock

- **Position:** Mounted crucifix, top — `mount`
- **Type:** `SUBMISSION` · **Slug:** `mounted-crucifix-armlock`
- **Steps:**
  1. From the mounted crucifix, keep one arm trapped by your leg.
  2. Straighten the trapped arm against your leg.
  3. Apply slowly.
- **Golden rule:** Their other arm is controlled too, so they cannot defend. Apply slowly.

### 15. Arm-Trap Rear Naked Choke

- **Position:** Back control, arm trapped — `back-control`
- **Type:** `SUBMISSION` · **Slug:** `arm-trap-rear-naked-choke`
- **Steps:**
  1. With one of their arms trapped, slide your choking arm under their chin.
  2. Lock the rear naked choke grip.
  3. Finish with only one hand defending.
- **Golden rule:** The arm trap takes away half their defense, so the choke comes fast. Apply with control.

### 16. Loop Choke from Turtle

- **Position:** Turtle, top — `turtle` · **Ruleset:** `GI`
- **Type:** `SUBMISSION` · **Slug:** `loop-choke-from-turtle`
- **Steps:**
  1. From the front of their turtle, get a deep collar grip.
  2. Loop your other arm over the back of their neck.
  3. Roll to tighten.
- **Golden rule:** Their head is already low in turtle. The loop choke needs nothing else.

### 17. Ten-Finger Guillotine

- **Position:** Front headlock or standing — `standing`
- **Type:** `SUBMISSION` · **Slug:** `ten-finger-guillotine`
- **Steps:**
  1. Wrap their neck with your arm.
  2. Clasp your hands palm to palm, all ten fingers.
  3. Pull up and arch to finish.
- **Golden rule:** Finish with your whole body, not the grip. The grip holds; your hips and back choke.

---

## Finishing Concepts

### 18. Leg Lock Chain: Kneebar to Toe Hold

- **Position:** Leg entanglements, bottom — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `kneebar-to-toe-hold-chain`
- **Steps:**
  1. Attack the kneebar.
  2. When they bend the leg to defend, switch to the toe hold.
  3. When they straighten to defend the toe hold, go back to the kneebar.
- **Golden rule:** Their defense to one leg lock is the entry to the other. Bent leg, toe hold; straight leg, kneebar.

### 19. Heel Hook Finishing Mechanics

- **Position:** Leg entanglements, bottom — `open-guard` · **Ruleset:** `NOGI`
- **Type:** `CONCEPT` · **Slug:** `heel-hook-finishing-mechanics`
- **Steps:**
  1. Control the knee line first.
  2. Control the heel, not the foot.
  3. Rotate your whole body, slowly.
- **Golden rule:** Knee line, heel, rotation, in that order. Skip one and it either fails or injures.

### 20. Triangle Finishes

- **Position:** Triangle, bottom — `closed-guard`
- **Type:** `CONCEPT` · **Slug:** `triangle-finishes`
- **Steps:**
  1. Adjust your angle before you squeeze.
  2. Pull their head down and their trapped arm across.
  3. Switch to the armbar or omoplata if they posture.
- **Golden rule:** Angle, then squeeze. A straight-on triangle is hard to finish however hard you squeeze.
