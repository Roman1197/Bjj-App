# White Belt — Batch 04: Submissions

20 submissions a white belt should be able to finish from the positions in batches 02 and 03.
Batch 01 has the defenses to most of them, so the two batches are best drilled side by side.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                            | Position      | Ruleset | Slug                               |
| --- | ------------------------------------ | ------------- | ------- | ---------------------------------- |
| 1   | Armbar from Closed Guard             | closed-guard  | BOTH    | `armbar-from-closed-guard`         |
| 2   | Triangle Choke from Closed Guard     | closed-guard  | BOTH    | `triangle-choke-from-closed-guard` |
| 3   | Kimura from Closed Guard             | closed-guard  | BOTH    | `kimura-from-closed-guard`         |
| 4   | Guillotine from Closed Guard         | closed-guard  | BOTH    | `guillotine-from-closed-guard`     |
| 5   | Cross Collar Choke from Closed Guard | closed-guard  | GI      | `cross-collar-choke-from-guard`    |
| 6   | Omoplata                             | closed-guard  | BOTH    | `omoplata`                         |
| 7   | Kimura from Half Guard (Bottom)      | half-guard    | BOTH    | `kimura-from-half-guard`           |
| 8   | Americana from Mount                 | mount         | BOTH    | `americana-from-mount`             |
| 9   | Armbar from Mount                    | mount         | BOTH    | `armbar-from-mount`                |
| 10  | Cross Collar Choke from Mount        | mount         | GI      | `cross-collar-choke-from-mount`    |
| 11  | Arm Triangle (Head and Arm Choke)    | mount         | BOTH    | `arm-triangle-choke`               |
| 12  | Ezekiel Choke from Mount             | mount         | GI      | `ezekiel-choke-from-mount`         |
| 13  | Americana from Side Control          | side-control  | BOTH    | `americana-from-side-control`      |
| 14  | Kimura from Side Control             | side-control  | BOTH    | `kimura-from-side-control`         |
| 15  | Paper Cutter Choke                   | side-control  | GI      | `paper-cutter-choke`               |
| 16  | North-South Choke                    | north-south   | BOTH    | `north-south-choke`                |
| 17  | Armbar from Knee on Belly            | knee-on-belly | BOTH    | `armbar-from-knee-on-belly`        |
| 18  | Rear Naked Choke                     | back-control  | BOTH    | `rear-naked-choke`                 |
| 19  | Bow and Arrow Choke                  | back-control  | GI      | `bow-and-arrow-choke`              |
| 20  | Straight Ankle Lock                  | open-guard    | BOTH    | `straight-ankle-lock`              |

All 20 are `type: SUBMISSION`, `level: FUNDAMENTAL`. Five are `GI`: the chokes built on
collar and lapel grips.

**Nothing here is illegal for white belts under IBJJF adult rules.** The straight ankle lock
is the only leg lock, and it's allowed at every belt. Heel hooks, knee bars, toe holds and
bicep slicers aren't, which is why the seed's `heel-hook-from-ashi-garami` (`ADVANCED`,
`ELITE`) doesn't appear in a white belt batch. Individual academies are often stricter
than IBJJF, so the app shouldn't present legality as universal.

---

## From the Guard

### 1. Armbar from Closed Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Slug:** `armbar-from-closed-guard` (already in the seed with the same level and tier)
- **Steps:**
  1. Control one arm at the wrist and pin it to your chest, then put your foot on their hip on the same side.
  2. Shrimp out to that side to get an angle, then swing your other leg over their head.
  3. Squeeze your knees together, keep their thumb pointing up, and lift your hips slowly.
- **Golden rule:** Lift your hips slowly and let your partner tap. The elbow goes from fine to injured over about an inch, so an armbar finished fast in the gym gets somebody hurt.

### 2. Triangle Choke from Closed Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Slug:** `triangle-choke-from-closed-guard` (already in the seed with the same level and tier)
- **Steps:**
  1. Push one of their arms back to their hip and shoot the leg on that side over their shoulder.
  2. Pull their head down and lock your ankle behind your other knee.
  3. Angle your hips off to the side of the trapped arm.
  4. Pull the head down and squeeze your knees together to finish.
- **Golden rule:** One arm in, one arm out. With both arms inside the triangle it doesn't choke, and with both outside it's just a headlock with your legs.

### 3. Kimura from Closed Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Slug:** `kimura-from-closed-guard`
- **Steps:**
  1. When they post a hand on the mat, grab that wrist with your same-side hand.
  2. Sit up, reach over their shoulder and grab your own wrist to lock the figure-four.
  3. Fall back to the side, open your guard, and shrimp out for an angle.
  4. Rotate their hand behind their back, keeping their elbow bent at 90 degrees.
- **Golden rule:** Keep the elbow at 90 degrees. The shoulder lock comes from rotating a bent arm. Let the arm straighten and you have nothing but a grip.

### 4. Guillotine from Closed Guard

- **Position:** Closed guard, bottom — `closed-guard`
- **Slug:** `guillotine-from-closed-guard`
- **Steps:**
  1. When their head drops forward, wrap your arm around their neck with your forearm under their throat.
  2. Grip your own wrist or clasp your hands, keeping their head tight to your chest.
  3. Close your guard high on their back and bring your elbow in toward your own hip.
  4. Arch back slightly and pull up with your forearm to finish.
- **Golden rule:** Finish with your whole body, not your arms. Guard closed, hips stretching them, forearm lifting. A guillotine squeezed with the arms alone crushes their jaw and chokes nothing.

### 5. Cross Collar Choke from Closed Guard

- **Position:** Closed guard, bottom — `closed-guard` · **Ruleset:** `GI`
- **Slug:** `cross-collar-choke-from-guard`
- **Steps:**
  1. Feed your first hand deep into their collar, four fingers inside, as close to the back of their neck as you can get.
  2. Put your second hand into the opposite collar, thumb inside.
  3. Break their posture down with your guard to take the slack out.
  4. Pull your elbows apart and down toward your hips to finish.
- **Golden rule:** Depth is everything. The first grip needs to reach behind the neck. A shallow grip chokes nothing, however hard you pull.

### 6. Omoplata

- **Position:** Closed guard, bottom — `closed-guard`
- **Slug:** `omoplata`
- **Steps:**
  1. Control one arm, put your foot on their hip on the same side, and shrimp out to a steep angle.
  2. Swing your other leg over their shoulder, passing it in front of their face, and trap the arm between your legs.
  3. Sit up, turn to face their feet, and wrap an arm over their far hip so they can't roll out.
  4. Walk your hips forward slowly, levering their hand away from their back.
- **Golden rule:** Stop them rolling first. An omoplata finished without hip control turns into a forward roll, so grab the far hip and sit up before you apply it.

### 7. Kimura from Half Guard (Bottom)

- **Position:** Half guard, bottom — `half-guard`
- **Slug:** `kimura-from-half-guard`
- **Steps:**
  1. When they post a hand on the mat beside you, grab that wrist.
  2. Reach over their shoulder and lock the figure-four with your other hand.
  3. Shrimp your hips out to open space for the arm.
  4. Rotate their hand toward their back, keeping the elbow bent.
- **Golden rule:** Make space before you rotate. Flat under their weight the arm has nowhere to go, and a hip escape is what creates the room to finish.

---

## From the Top

### 8. Americana from Mount

- **Position:** Mount, top — `mount`
- **Slug:** `americana-from-mount`
- **Steps:**
  1. Pin one of their wrists to the mat beside their head, elbow bent, palm up.
  2. Slide your other hand under their upper arm and grip your own wrist to lock the figure-four.
  3. Keep their hand pinned to the mat and slide it down toward their hip.
  4. Lift their elbow slightly to finish.
- **Golden rule:** Keep the back of their hand on the mat. If the hand lifts, the arm can turn and escape. Paint it along the mat, slowly.

### 9. Armbar from Mount

- **Position:** Mount, top — `mount`
- **Slug:** `armbar-from-mount`
- **Steps:**
  1. From high mount, trap one arm against your chest with both of your arms.
  2. Post your hand on their chest and swing your leg over their head as you sit back close to their shoulder.
  3. Squeeze your knees together, keep their thumb pointing up, and lie back.
  4. Lift your hips slowly to finish.
- **Golden rule:** Sit down close to their shoulder. A gap between your hips and their shoulder lets them pull the elbow out as you fall back.

### 10. Cross Collar Choke from Mount

- **Position:** Mount, top — `mount` · **Ruleset:** `GI`
- **Slug:** `cross-collar-choke-from-mount`
- **Steps:**
  1. Feed your first hand deep into their collar, four fingers inside, behind their neck.
  2. Put your second hand into the opposite collar.
  3. Drop your head to the mat beside theirs, on the side of your second hand.
  4. Pull your elbows back and apart to finish.
- **Golden rule:** Drop your head to the mat. It stops them bridging you over the top, which they'll try the moment they feel both grips.

### 11. Arm Triangle (Head and Arm Choke)

- **Position:** Mount, top — `mount`
- **Slug:** `arm-triangle-choke`
- **Steps:**
  1. Push one of their arms across their face and pin it there with your head.
  2. Wrap your arm around their neck and grip your own biceps, putting your other hand on your head.
  3. Step off the mount to the side opposite their trapped arm.
  4. Drop your chest and squeeze your elbows together to finish.
- **Golden rule:** Get off the mount to finish. Staying on top leaves no angle, so move to the side and let your bodyweight close the choke.

### 12. Ezekiel Choke from Mount

- **Position:** Mount, top — `mount` · **Ruleset:** `GI`
- **Slug:** `ezekiel-choke-from-mount`
- **Steps:**
  1. Reach one arm behind their neck and grip inside your own opposite sleeve.
  2. Bring your other hand across the front of their throat, blade of the hand down.
  3. Push that forearm across their throat while pulling on the sleeve grip.
- **Golden rule:** This choke is compressed, not squeezed. It works from mount when their hands are busy defending other chokes. It can also crush the windpipe, so apply it slowly and release the moment they tap.

### 13. Americana from Side Control

- **Position:** Side control, top — `side-control`
- **Slug:** `americana-from-side-control`
- **Steps:**
  1. Pin their far wrist to the mat beside their head, elbow bent, palm up.
  2. Slide your other hand under their upper arm and grip your own wrist.
  3. Keep your chest heavy on theirs so they can't turn into you.
  4. Paint their hand down toward their hip and lift the elbow slightly.
- **Golden rule:** Stay heavy while you finish. Lift your chest to reach the arm and they turn in, and the americana is gone along with your side control.

### 14. Kimura from Side Control

- **Position:** Side control, top — `side-control`
- **Slug:** `kimura-from-side-control`
- **Steps:**
  1. Grab their far wrist and put a figure-four on it, your other arm going under their upper arm.
  2. Step your near leg over their head, or tight against it, to stop them rolling.
  3. Lift their arm away from their body, keeping the elbow bent.
  4. Rotate their hand behind their back to finish.
- **Golden rule:** Lift the arm off their body before you rotate. Stuck to their side, the arm can't move. Rotate it there and you just drag them along with it.

### 15. Paper Cutter Choke

- **Position:** Side control, top — `side-control` · **Ruleset:** `GI`
- **Slug:** `paper-cutter-choke`
- **Steps:**
  1. Feed your far-side hand deep into their far collar, thumb inside.
  2. Bring your other forearm across their throat, blade of the arm on the neck.
  3. Keep your chest on them and drop your elbow toward the mat on the far side.
- **Golden rule:** Close the choke with the elbow, not the hand. Pulling the collar only takes up slack. The choke comes when the forearm drops across the neck.

### 16. North-South Choke

- **Position:** North-south, top — `north-south`
- **Slug:** `north-south-choke`
- **Steps:**
  1. Wrap your arm under their neck from north-south, trapping their near arm outside so it can't come between you.
  2. Grip your own wrist or clamp your hand in your armpit, your ribs tight against their neck.
  3. Sprawl your hips back and drop your chest to close the choke between your arm and your ribs.
- **Golden rule:** The choke comes from your hips, not your arms. It also comes on slowly and without much warning, so apply it gradually and your partner should tap as soon as they feel it.

### 17. Armbar from Knee on Belly

- **Position:** Knee on belly, top — `knee-on-belly`
- **Slug:** `armbar-from-knee-on-belly`
- **Steps:**
  1. When they push on your knee to relieve the pressure, grab that arm and pull it up.
  2. Step your far leg around their head.
  3. Sit down close to their shoulder, knees together, their thumb pointing up.
  4. Lie back and lift your hips slowly.
- **Golden rule:** Let them give you the arm. Nobody lets knee on belly sit for long, so the push is coming. Be ready for it instead of hunting for the arm.

---

## From the Back

### 18. Rear Naked Choke

- **Position:** Back control, attacking — `back-control`
- **Slug:** `rear-naked-choke`
- **Steps:**
  1. From the seatbelt, slide your choking arm under their chin until the crook of your elbow is at their throat.
  2. Grip your other biceps, and put that hand on the back of their head.
  3. Keep your head tight beside theirs and bring your elbows together.
  4. Expand your chest to finish. Don't just squeeze your arms.
- **Golden rule:** The crook of the elbow goes on the throat, not the forearm across it. It's a blood choke that works in seconds, which is why it has to be applied with control and released the instant they tap.

### 19. Bow and Arrow Choke

- **Position:** Back control, attacking — `back-control` · **Ruleset:** `GI`
- **Slug:** `bow-and-arrow-choke`
- **Steps:**
  1. From the back, feed your top hand deep into their far collar.
  2. Let the hook on that side go and grab their near pant leg at the knee with your other hand.
  3. Turn onto your side and swing your freed leg over their near hip.
  4. Pull the collar and the leg in opposite directions, like drawing a bow.
- **Golden rule:** Stretch them out, don't lean in. The choke comes from straightening their body between the collar and the knee, so keep your hips back and away.

### 20. Straight Ankle Lock

- **Position:** Open guard, bottom — `open-guard`
- **Slug:** `straight-ankle-lock`
- **Steps:**
  1. Trap one of their feet under your armpit, toes pointing behind you.
  2. Put your foot on the hip on that side, and your other leg over or between their legs.
  3. Wrap your forearm under their Achilles tendon, blade of the wrist against it, and grip your own collar or hand.
  4. Arch back slowly, driving the wrist into the Achilles.
- **Golden rule:** It's a straight lock, so never twist. Rotating the foot turns it into a lock that tears ligaments, which is why the twisting leg locks are illegal for white belts. Arch back slowly and let them tap.

---

## Standing safety note

This batch is the attacking side of batch 01's rule: **tap early, tap often.** The person
applying the submission is the other half of that. Everything here is applied slowly and
released the instant they tap. The chokes put people out in seconds, and joint locks
injure over a range the size of a knuckle. At white belt, the partner who finishes gently is
the one people want to train with.
