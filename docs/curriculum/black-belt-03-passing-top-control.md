# Black Belt — Batch 03: Passing and Top Control

20 passing and top systems: choosing a passing style, moving between pins, and turning top
position into finishes against people who defend well.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                                    | Type    | Position      | Slug                          |
| --- | -------------------------------------------- | ------- | ------------- | ----------------------------- |
| 1   | Choosing a Passing Style                     | CONCEPT | —             | `choosing-a-passing-style`    |
| 2   | Berimbolo Counter: Backstep to Leg Drag      | PASS    | de-la-riva    | `berimbolo-counter-backstep`  |
| 3   | Passing Chains: Knee Cut, Backstep, Leg Drag | CONCEPT | half-guard    | `passing-chains`              |
| 4   | Leg Pinning                                  | CONCEPT | open-guard    | `leg-pinning`                 |
| 5   | Head Position in Passing                     | CONCEPT | —             | `head-position-passing`       |
| 6   | Grip Fighting on Top                         | CONCEPT | —             | `grip-fighting-top`           |
| 7   | Passing Bigger and Smaller Opponents         | CONCEPT | —             | `passing-by-size`             |
| 8   | Hierarchy of Pins                            | CONCEPT | —             | `hierarchy-of-pins`           |
| 9   | Moving Between Pins                          | CONCEPT | —             | `moving-between-pins`         |
| 10  | Submission Menus from Every Pin              | CONCEPT | —             | `submission-menus`            |
| 11  | Riding the Turtle                            | CONCEPT | turtle        | `riding-the-turtle`           |
| 12  | Back Control Hierarchy                       | CONCEPT | back-control  | `back-control-hierarchy`      |
| 13  | Mount Hierarchy                              | CONCEPT | mount         | `mount-hierarchy`             |
| 14  | Knee on Belly as a Hub                       | CONCEPT | knee-on-belly | `knee-on-belly-hub`           |
| 15  | Top Game in Competition                      | CONCEPT | —             | `top-game-competition`        |
| 16  | Winning Scrambles                            | CONCEPT | —             | `winning-scrambles`           |
| 17  | Double Attacks from Top                      | CONCEPT | —             | `double-attacks-top`          |
| 18  | Resting on Top                               | CONCEPT | —             | `resting-on-top`              |
| 19  | Positional Sparring for Passing              | DRILL   | open-guard    | `positional-sparring-passing` |
| 20  | Teaching Passing                             | CONCEPT | —             | `teaching-passing`            |

All 20 are `level: ADVANCED`. Types: 18 `CONCEPT`, 1 `PASS`, 1 `DRILL`. All are `ruleset: BOTH`. #1, #5, #6, #7, #8, #9, #10, #15, #16, #17, #18, #20 apply across positions, so they carry no `Position` (`positionId` is optional).

**Black belt material is systems, not a longer list of moves.** Most of these records are
`CONCEPT` or `DRILL`: they tie together techniques from earlier batches and say how to apply
them, rather than teaching a new movement. That reflects how black belt curricula usually
work. It also avoids padding the list with obscure techniques, or with renamed copies of
earlier ones, just to reach 20.

---

## Passing Systems

### 1. Choosing a Passing Style

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `choosing-a-passing-style`
- **Steps:**
  1. Identify the guard: closed, open, half, leg lock.
  2. Match your passing style: pressure against open guards, speed against heavy players, leg lock-safe against entanglements.
  3. Switch styles if the first isn't working.
- **Golden rule:** Match the pass to the guard. One passing style doesn't beat every guard.

### 2. Berimbolo Counter: Backstep to Leg Drag

- **Position:** De La Riva, top — `de-la-riva`
- **Type:** `PASS` · **Slug:** `berimbolo-counter-backstep`
- **Steps:**
  1. As they invert for the berimbolo, backstep your hooked leg.
  2. Their hips land facing away from you.
  3. Pin the leg across into a leg drag.
- **Golden rule:** Their inversion puts their legs in the air. The leg drag takes them while they are there.

### 3. Passing Chains: Knee Cut, Backstep, Leg Drag

- **Position:** Half guard, top — `half-guard`
- **Type:** `CONCEPT` · **Slug:** `passing-chains`
- **Steps:**
  1. Attack the knee cut.
  2. When they turn in, backstep.
  3. When they recover the leg, leg drag.
- **Golden rule:** Their defense to one pass opens the next. Chain them.

### 4. Leg Pinning

- **Position:** Open guard, top — `open-guard`
- **Type:** `CONCEPT` · **Slug:** `leg-pinning`
- **Steps:**
  1. Pin their legs with your hips and knees, not your hands.
  2. Keep your hands free for grips on their upper body.
  3. Pass while the legs are pinned.
- **Golden rule:** Pin the legs with your body. Hands tire; hips do not.

### 5. Head Position in Passing

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `head-position-passing`
- **Steps:**
  1. Keep your head up and away from their hands.
  2. Drive your head into their chest or hip when you pass under pressure.
  3. Never let your head drop between their legs.
- **Golden rule:** Your head decides your posture. Head down, you get triangled or looped.

### 6. Grip Fighting on Top

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `grip-fighting-top`
- **Steps:**
  1. Break their grips before you pass.
  2. Get your own grips on their legs or collar.
  3. Pass from your grips.
- **Golden rule:** You cannot pass a guard that has your sleeves. Break grips first.

### 7. Passing Bigger and Smaller Opponents

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `passing-by-size`
- **Steps:**
  1. Against bigger opponents, pass with speed and angles.
  2. Against smaller opponents, pass with pressure.
  3. Don't fight their strength.
- **Golden rule:** Pass against their weakness. Size decides which passes work.

---

## Top Control Systems

### 8. Hierarchy of Pins

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `hierarchy-of-pins`
- **Steps:**
  1. Rank the pins: back, mount, knee on belly, side control.
  2. Move up the hierarchy when safe.
  3. Don't give up a pin to reach a better one unless the transition is safe.
- **Golden rule:** Move up only when it is safe. A lost transition costs the position you had.

### 9. Moving Between Pins

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `moving-between-pins`
- **Steps:**
  1. Keep your weight on them through every transition.
  2. Move when they are busy defending something.
  3. Don't give them space during the move.
- **Golden rule:** Transitions are where escapes happen. Keep contact through every one.

### 10. Submission Menus from Every Pin

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `submission-menus`
- **Steps:**
  1. Know two submissions from each pin.
  2. Attack one to open the other.
  3. Move to the next pin when both are defended.
- **Golden rule:** Every pin has a menu. Know it before you get there.

### 11. Riding the Turtle

- **Position:** Turtle, top — `turtle`
- **Type:** `CONCEPT` · **Slug:** `riding-the-turtle`
- **Steps:**
  1. Use wrestling rides: the spiral ride, the leg ride, the crab ride.
  2. Break them down or take the back.
  3. Don't let them stand up.
- **Golden rule:** Turtle is a position you can ride. Wrestlers have a whole game there.

### 12. Back Control Hierarchy

- **Position:** Back control, attacking — `back-control`
- **Type:** `CONCEPT` · **Slug:** `back-control-hierarchy`
- **Steps:**
  1. Know the controls: seatbelt, hooks, body triangle, arm trap.
  2. Add controls one at a time.
  3. Attack when enough controls are in.
- **Golden rule:** Control before choking. A choke from a loose back is a choke that fails.

### 13. Mount Hierarchy

- **Position:** Mount, top — `mount`
- **Type:** `CONCEPT` · **Slug:** `mount-hierarchy`
- **Steps:**
  1. Know the mounts: low, high, S-mount, technical, crucifix.
  2. Move up as they defend.
  3. Attack from each.
- **Golden rule:** Mount is five positions. Moving between them keeps the attacks coming.

### 14. Knee on Belly as a Hub

- **Position:** Knee on belly, top — `knee-on-belly`
- **Type:** `CONCEPT` · **Slug:** `knee-on-belly-hub`
- **Steps:**
  1. Use knee on belly to move between side control, mount, north-south and the back.
  2. Pass through it whenever a transition would otherwise give them space.
  3. Attack from it when they push on the knee.
- **Golden rule:** Knee on belly connects every pin. It keeps weight on them while you change sides.

### 15. Top Game in Competition

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `top-game-competition`
- **Steps:**
  1. Know the points for each pin.
  2. Hold positions long enough to score.
  3. Play for points or submissions depending on the rules.
- **Golden rule:** Score before you risk. In a points match, a secure pin beats a risky submission.

### 16. Winning Scrambles

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `winning-scrambles`
- **Steps:**
  1. In a scramble, go to the back or the top, not the guard.
  2. Keep hold of something: a leg, an arm, the back.
  3. Don't stop moving until the position settles.
- **Golden rule:** Scrambles go to whoever keeps moving and holding on.

### 17. Double Attacks from Top

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `double-attacks-top`
- **Steps:**
  1. Threaten a choke and an arm lock from the same grip.
  2. Make them choose which to defend.
  3. Finish the one they left open.
- **Golden rule:** Two attacks, one defense. Make them choose.

### 18. Resting on Top

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `resting-on-top`
- **Steps:**
  1. Settle your weight so they carry it, not your arms.
  2. Breathe while you hold the pin.
  3. Attack again when recovered.
- **Golden rule:** Let gravity do the work. A tired top player loses the position.

### 19. Positional Sparring for Passing

- **Position:** Open guard, top — `open-guard`
- **Type:** `DRILL` · **Slug:** `positional-sparring-passing`
- **Steps:**
  1. Start rounds with one person in guard.
  2. The top person wins by passing and holding for three seconds; the bottom by sweeping or submitting.
  3. Reset after each outcome.
- **Golden rule:** Train passing against resistance. It is the only way passes get tested.

### 20. Teaching Passing

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `teaching-passing`
- **Steps:**
  1. Start with posture and one pass per guard.
  2. Add chains once the individual passes work.
  3. Use positional sparring for each guard.
- **Golden rule:** Teach posture before passes. Every pass fails from broken posture.
