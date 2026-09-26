# Black Belt — Batch 04: Submissions

20 submission systems: the mechanics that make submissions finish, the systems that link
them, and finishing safely as the person other people train with.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                                        | Type    | Position     | Slug                            |
| --- | ------------------------------------------------ | ------- | ------------ | ------------------------------- |
| 1   | Controlling the Escape Line                      | CONCEPT | —            | `controlling-escape-line`       |
| 2   | Choke Mechanics                                  | CONCEPT | —            | `choke-mechanics`               |
| 3   | Joint Lock Mechanics                             | CONCEPT | —            | `joint-lock-mechanics`          |
| 4   | Submission Chains Across Positions               | CONCEPT | —            | `submission-chains-positions`   |
| 5   | Attacking in Transitions                         | CONCEPT | —            | `attacking-transitions`         |
| 6   | Attacking the Defense                            | CONCEPT | —            | `attacking-the-defense`         |
| 7   | Position Before Submission, and When to Break It | CONCEPT | —            | `position-before-submission`    |
| 8   | Leg Lock Systems: the Heel Line                  | CONCEPT | open-guard   | `heel-line-control`             |
| 9   | Kimura System                                    | CONCEPT | —            | `kimura-system`                 |
| 10  | Crucifix System                                  | CONCEPT | turtle       | `crucifix-system`               |
| 11  | Arm Triangle System                              | CONCEPT | side-control | `arm-triangle-system`           |
| 12  | Gi Choke System                                  | CONCEPT | —            | `gi-choke-system`               |
| 13  | Guillotine System                                | CONCEPT | —            | `guillotine-system`             |
| 14  | Counter-Submissions                              | CONCEPT | —            | `counter-submissions`           |
| 15  | Submissions from Bottom Under Pressure           | CONCEPT | —            | `submissions-under-pressure`    |
| 16  | Controlled Application                           | CONCEPT | —            | `controlled-application`        |
| 17  | Submission Selection by Ruleset                  | CONCEPT | —            | `submission-selection-ruleset`  |
| 18  | Finishing Bigger Opponents                       | CONCEPT | —            | `finishing-bigger-opponents`    |
| 19  | Positional Sparring for Finishing                | DRILL   | —            | `positional-sparring-finishing` |
| 20  | Teaching Submissions Safely                      | CONCEPT | —            | `teaching-submissions`          |

All 20 are `level: ADVANCED`. Types: 19 `CONCEPT`, 1 `DRILL`. All are `ruleset: BOTH` except #8 (`NOGI`); #12 (`GI`). #1, #2, #3, #4, #5, #6, #7, #9, #12, #13, #14, #15, #16, #17, #18, #19, #20 apply across positions, so they carry no `Position` (`positionId` is optional).

**Black belt material is systems, not a longer list of moves.** Most of these records are
`CONCEPT` or `DRILL`: they tie together techniques from earlier batches and say how to apply
them, rather than teaching a new movement. That reflects how black belt curricula usually
work. It also avoids padding the list with obscure techniques, or with renamed copies of
earlier ones, just to reach 20.

---

## Mechanics

### 1. Controlling the Escape Line

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `controlling-escape-line`
- **Steps:**
  1. Find the direction they will escape from each submission.
  2. Block that direction before you finish.
  3. Finish only once the escape is closed.
- **Golden rule:** Close the escape, then finish. Submissions fail because the escape was open, not because of strength.

### 2. Choke Mechanics

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `choke-mechanics`
- **Steps:**
  1. Put pressure on the sides of the neck for blood chokes.
  2. Take out the slack before you squeeze.
  3. Squeeze with your body, not only your arms.
- **Golden rule:** Remove slack, then squeeze with your whole body.

### 3. Joint Lock Mechanics

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `joint-lock-mechanics`
- **Steps:**
  1. Isolate one joint.
  2. Control the joints above and below it.
  3. Apply slowly against the direction it bends.
- **Golden rule:** Isolate, control, apply slowly. Speed injures; control finishes.

### 4. Submission Chains Across Positions

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `submission-chains-positions`
- **Steps:**
  1. Link submissions across positions: kimura to back to choke.
  2. Move with the submission as they defend.
  3. Don't let go of one attack until the next is on.
- **Golden rule:** Keep one attack on at all times. Letting go between attacks gives them time.

### 5. Attacking in Transitions

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `attacking-transitions`
- **Steps:**
  1. Attack while they are moving between positions.
  2. Catch arms and legs that are away from the body during movement.
  3. Finish before they settle.
- **Golden rule:** Transitions expose limbs. Attack them there.

### 6. Attacking the Defense

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `attacking-the-defense`
- **Steps:**
  1. Know how each submission is defended.
  2. Attack what the defense exposes.
  3. Chain the two.
- **Golden rule:** Their defense is your next attack.

### 7. Position Before Submission, and When to Break It

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `position-before-submission`
- **Steps:**
  1. By default, secure the position before attacking.
  2. Attack early when the submission is there and missing it costs little.
  3. Don't attack when missing it costs the position you worked for.
- **Golden rule:** Weigh what a miss costs. The rule is a default, not a law.

---

## Systems

### 8. Leg Lock Systems: the Heel Line

- **Position:** Leg entanglements, bottom — `open-guard` · **Ruleset:** `NOGI`
- **Type:** `CONCEPT` · **Slug:** `heel-line-control`
- **Steps:**
  1. Control the heel before you attack it.
  2. Keep their knee line trapped.
  3. Move between entanglements to follow their escapes.
- **Golden rule:** Control the heel line and knee line. Without both, leg locks slip or injure.

### 9. Kimura System

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `kimura-system`
- **Steps:**
  1. Use the kimura grip from every position: guard, half guard, side control, back.
  2. Use it as a control, not only a submission.
  3. Finish, sweep or take the back from it.
- **Golden rule:** The kimura grip controls the shoulder. Use it everywhere.

### 10. Crucifix System

- **Position:** Crucifix, top — `turtle`
- **Type:** `CONCEPT` · **Slug:** `crucifix-system`
- **Steps:**
  1. Enter the crucifix from turtle, side control and mount.
  2. Attack the choke and armlock from it.
  3. Don't let the trapped arm go.
- **Golden rule:** Both arms controlled means no defense. The crucifix is a system of finishes.

### 11. Arm Triangle System

- **Position:** Side control, top — `side-control`
- **Type:** `CONCEPT` · **Slug:** `arm-triangle-system`
- **Steps:**
  1. Link the arm triangle, D'Arce and anaconda.
  2. Enter from mount, side control, half guard and front headlock.
  3. Finish from the side.
- **Golden rule:** Head and arm chokes are one family. Learn them together.

### 12. Gi Choke System

- **Position:** Any position — no position · **Ruleset:** `GI`
- **Type:** `CONCEPT` · **Slug:** `gi-choke-system`
- **Steps:**
  1. Link collar, lapel and sleeve chokes.
  2. Use the gi to trap limbs as well as choke.
  3. Attack from every position.
- **Golden rule:** The gi gives you grips that cannot be escaped easily. Use them.

### 13. Guillotine System

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `guillotine-system`
- **Steps:**
  1. Link the arm-in, no-arm and high-elbow guillotines.
  2. Enter from standing, guard and front headlock.
  3. Finish with your whole body, not your arms.
- **Golden rule:** Guillotines finish with the body. The arms only hold.

### 14. Counter-Submissions

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `counter-submissions`
- **Steps:**
  1. Know which submission each attack exposes to you.
  2. Counter when their attack leaves a limb open.
  3. Only counter from safety.
- **Golden rule:** Counter only when safe. A counter that leaves you exposed is a trade.

### 15. Submissions from Bottom Under Pressure

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `submissions-under-pressure`
- **Steps:**
  1. Look for submissions from bad positions: kimura, guillotine, buggy choke.
  2. Use them to make them defend.
  3. Escape while they defend.
- **Golden rule:** Attack to escape. A submission threat from the bottom buys space.

---

## Safety and Teaching

### 16. Controlled Application

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `controlled-application`
- **Steps:**
  1. Apply submissions slowly in training.
  2. Give your partner time to tap.
  3. Release immediately on the tap.
- **Golden rule:** Slow finishes build trust. Fast finishes injure training partners.

### 17. Submission Selection by Ruleset

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `submission-selection-ruleset`
- **Steps:**
  1. Know which submissions the ruleset allows.
  2. Build a game that works under your usual rules.
  3. Train the rest for self-defense and other rulesets.
- **Golden rule:** Know the rules. A disqualification is a loss.

### 18. Finishing Bigger Opponents

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `finishing-bigger-opponents`
- **Steps:**
  1. Prefer chokes; limbs are harder to isolate.
  2. Use your whole body on their limb.
  3. Control their escape before you finish.
- **Golden rule:** Chokes work regardless of size.

### 19. Positional Sparring for Finishing

- **Position:** Any position — no position
- **Type:** `DRILL` · **Slug:** `positional-sparring-finishing`
- **Steps:**
  1. Start with a submission partly set.
  2. The attacker wins by finishing; the defender by escaping.
  3. Reset after each outcome.
- **Golden rule:** Train finishing against resistance. Submissions that never face resistance fail against it.

### 20. Teaching Submissions Safely

- **Position:** Any position — no position
- **Type:** `CONCEPT` · **Slug:** `teaching-submissions`
- **Steps:**
  1. Teach tapping before submissions.
  2. Teach control before finishing.
  3. Supervise leg locks and neck attacks closely.
- **Golden rule:** Tap first, then submissions. Students who can't tap properly get hurt.
