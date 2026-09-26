# Blue Belt — Batch 02: Guards and Sweeps

20 guards and sweeps for the open guard game a blue belt builds on top of closed guard,
half guard and butterfly: spider, lasso, De La Riva, X-guard, single leg X and deep half.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                  | Type       | Position        | Slug                           |
| --- | -------------------------- | ---------- | --------------- | ------------------------------ |
| 1   | Spider Guard               | GUARD      | open-guard      | `spider-guard`                 |
| 2   | Lasso Guard                | GUARD      | open-guard      | `lasso-guard`                  |
| 3   | De La Riva Guard           | GUARD      | de-la-riva      | `de-la-riva-guard`             |
| 4   | Reverse De La Riva         | GUARD      | de-la-riva      | `reverse-de-la-riva`           |
| 5   | X-Guard Entry              | GUARD      | open-guard      | `x-guard-entry`                |
| 6   | Single Leg X Entry         | GUARD      | open-guard      | `single-leg-x-entry`           |
| 7   | Shin-to-Shin Guard         | GUARD      | open-guard      | `shin-to-shin-guard`           |
| 8   | Deep Half Guard Entry      | GUARD      | half-guard      | `deep-half-entry`              |
| 9   | Guard Retention: Inversion | GUARD      | open-guard      | `guard-retention-inversion`    |
| 10  | Leg Pummeling              | GUARD      | open-guard      | `leg-pummel-retention`         |
| 11  | Spider Guard Tripod Sweep  | SWEEP      | open-guard      | `spider-guard-tripod-sweep`    |
| 12  | De La Riva Trip            | SWEEP      | de-la-riva      | `de-la-riva-trip`              |
| 13  | Balloon Sweep              | SWEEP      | open-guard      | `balloon-sweep`                |
| 14  | X-Guard Sweep              | SWEEP      | open-guard      | `x-guard-sweep`                |
| 15  | Single Leg X Sweep         | SWEEP      | open-guard      | `single-leg-x-sweep`           |
| 16  | Shin-to-Shin to Single Leg | SWEEP      | open-guard      | `shin-to-shin-single-leg`      |
| 17  | Half Butterfly Sweep       | SWEEP      | half-guard      | `half-butterfly-sweep`         |
| 18  | Kimura Grip Sweep          | SWEEP      | half-guard      | `kimura-grip-sweep`            |
| 19  | Waiter Sweep               | SWEEP      | half-guard      | `waiter-sweep`                 |
| 20  | Butterfly Arm Drag to Back | TRANSITION | butterfly-guard | `butterfly-arm-drag-back-take` |

All 20 are `level: INTERMEDIATE`. Types: 10 `GUARD`, 9 `SWEEP`, 1 `TRANSITION`. All are `ruleset: BOTH` except #1, #2, #11 (`GI`).

**Several of these guards have no `Position` of their own yet.** Spider, lasso, X-guard, single
leg X, shin-to-shin and reverse De La Riva are filed under `open-guard` or `de-la-riva`, and
deep half under `half-guard`. Each record names the real position; see the README.

---

## Guards

### 1. Spider Guard

- **Position:** Spider guard, bottom — `open-guard` · **Ruleset:** `GI`
- **Type:** `GUARD` · **Slug:** `spider-guard`
- **Steps:**
  1. Grip both sleeves at the cuff. Pistol-grip the sleeve end rather than hooking fingers inside it.
  2. Put one foot in the crook of each elbow or biceps, knees pointing out.
  3. Push with your feet and pull with your hands to stretch their arms.
- **Golden rule:** Keep tension on the sleeves. Slack lets them bend the arm and strip your foot, and fingers hooked inside a cuff get broken.

### 2. Lasso Guard

- **Position:** Lasso guard, bottom — `open-guard` · **Ruleset:** `GI`
- **Type:** `GUARD` · **Slug:** `lasso-guard`
- **Steps:**
  1. Grip their sleeve and swing your leg over the top of that arm, wrapping it from the outside.
  2. Hook your foot so your shin binds their arm against your leg.
  3. Keep your other foot on their hip or biceps.
- **Golden rule:** The lasso holds because you keep the sleeve. Let go of the grip and the wrap is just a leg resting on their arm.

### 3. De La Riva Guard

- **Position:** De La Riva, bottom — `de-la-riva`
- **Type:** `GUARD` · **Slug:** `de-la-riva-guard`
- **Steps:**
  1. Hook your outside leg around the outside of their lead leg, your foot on the inside of their thigh.
  2. Grip the ankle on that side and a sleeve or collar with your other hand.
  3. Put your other foot on their hip or biceps to control distance.
- **Golden rule:** Keep the hook tight and the ankle gripped. A loose hook slides off the moment they step back.

### 4. Reverse De La Riva

- **Position:** Reverse De La Riva, bottom — `de-la-riva`
- **Type:** `GUARD` · **Slug:** `reverse-de-la-riva`
- **Steps:**
  1. Thread your inside leg between their legs and hook your foot around the outside of their lead knee.
  2. Grip the heel or pants of that leg.
  3. Keep your other foot on their far hip and stay on your side.
- **Golden rule:** Stay on your side, facing their leg. Flat on your back, reverse De La Riva is a leg they can knee cut straight over.

### 5. X-Guard Entry

- **Position:** X-guard, from butterfly or seated guard — `open-guard`
- **Type:** `GUARD` · **Slug:** `x-guard-entry`
- **Steps:**
  1. Slide underneath them so your hips are below their lead leg.
  2. Wrap that leg with your arm at the thigh.
  3. Put one foot behind their knee and the other on the front of their hip, crossing into an X.
- **Golden rule:** Get under their base first. X-guard only works with your hips directly under the leg.

### 6. Single Leg X Entry

- **Position:** Single leg X, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `single-leg-x-entry`
- **Steps:**
  1. Hug one of their legs, the foot at your hip.
  2. Hook your inside leg behind their leg at the back of the knee or thigh.
  3. Put your outside foot on their hip.
- **Golden rule:** Keep their knee pinched between your legs. If the knee comes loose, they step over and pass.

### 7. Shin-to-Shin Guard

- **Position:** Seated guard, bottom — `open-guard`
- **Type:** `GUARD` · **Slug:** `shin-to-shin-guard`
- **Steps:**
  1. Sitting up, put your shin across the front of their shin.
  2. Grip the same-side ankle or pants and a sleeve or collar.
  3. Use the shin contact to follow them as they move and set up entries.
- **Golden rule:** Stay sitting up. Shin-to-shin is a seated guard, and lying back gives them the pass.

### 8. Deep Half Guard Entry

- **Position:** Deep half guard, bottom — `half-guard`
- **Type:** `GUARD` · **Slug:** `deep-half-entry`
- **Steps:**
  1. From half guard, get your top knee and hip under them.
  2. Slide your head and shoulders under their hips toward their far knee.
  3. Hug their trapped leg with both arms, your legs locked around it.
- **Golden rule:** Get all the way under. Halfway into deep half, they flatten you and crossface.

### 9. Guard Retention: Inversion

- **Position:** Open guard, being passed — `open-guard`
- **Type:** `GUARD` · **Slug:** `guard-retention-inversion`
- **Steps:**
  1. As they get past your knees, tuck your chin and roll back onto your shoulders.
  2. Swing your legs over to face them again, bringing your knees back between you.
  3. Return to open guard with your feet on their hips.
- **Golden rule:** Invert on your shoulders, never your neck. If you can't do it without neck pressure yet, hip escape instead.

### 10. Leg Pummeling

- **Position:** Open guard, being passed — `open-guard`
- **Type:** `GUARD` · **Slug:** `leg-pummel-retention`
- **Steps:**
  1. When they grip your pants or knees, circle your feet and knees inward to break the grip.
  2. Pummel your feet back to their hips as they try to go around.
  3. Keep your knees moving so they can't pin both legs to one side.
- **Golden rule:** Keep your legs moving. A still leg is a gripped leg, and gripped legs get thrown aside.

---

## Sweeps

### 11. Spider Guard Tripod Sweep

- **Position:** Spider guard, bottom — `open-guard` · **Ruleset:** `GI`
- **Type:** `SWEEP` · **Slug:** `spider-guard-tripod-sweep`
- **Steps:**
  1. Keep one foot in the biceps and the sleeve grip on that side.
  2. Let go of the other sleeve and grab the heel on that side, hooking your foot behind it.
  3. Move the biceps foot to their opposite hip and push, so they fall back over the blocked heel.
  4. Come up on top.
- **Golden rule:** Change one grip at a time. Let go of both feet together and they pass before the sweep is set.

### 12. De La Riva Trip

- **Position:** De La Riva, bottom — `de-la-riva`
- **Type:** `SWEEP` · **Slug:** `de-la-riva-trip`
- **Steps:**
  1. Keep the De La Riva hook and reach under to grab their far heel.
  2. Push their hip with your free foot while pulling the heel.
  3. As they fall back, come up on top.
- **Golden rule:** Pull the heel as you push. Pushing alone lets them step back; the heel grip is what takes the step away.

### 13. Balloon Sweep

- **Position:** Open guard, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `balloon-sweep`
- **Steps:**
  1. Put both feet on their hips and grip their sleeves or collar.
  2. Pull them forward onto your feet so their weight is loaded.
  3. Roll back and straighten your legs to lift them over your head.
  4. Follow them over and come up on top.
- **Golden rule:** Load them first. They have to be falling onto your feet before you roll, or you're only pushing them away.

### 14. X-Guard Sweep

- **Position:** X-guard, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `x-guard-sweep`
- **Steps:**
  1. Straighten both legs to stretch their leg and take their balance.
  2. Keep hugging the leg and technical stand up while they're off balance.
  3. Drive forward to put them down, still holding the leg.
- **Golden rule:** Stand up while they're stretched. Wait, and they recover their base and sit on you.

### 15. Single Leg X Sweep

- **Position:** Single leg X, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `single-leg-x-sweep`
- **Steps:**
  1. Hug their foot and push their hip away with your outside foot.
  2. As they sit down or fall back, technical stand up still holding the foot.
  3. Come up on top, or finish with a straight ankle lock.
- **Golden rule:** Keep the foot as you stand. Let go and they're back in their guard; hold on and the ankle lock stays live.

### 16. Shin-to-Shin to Single Leg

- **Position:** Seated guard, bottom — `open-guard`
- **Type:** `SWEEP` · **Slug:** `shin-to-shin-single-leg`
- **Steps:**
  1. From shin-to-shin, grip their ankle and pull the leg in.
  2. Come up onto your knee, hugging the leg.
  3. Stand up into a single leg and finish it.
- **Golden rule:** Come up as they pull away. Their step back is what lifts you up with the leg.

### 17. Half Butterfly Sweep

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `SWEEP` · **Slug:** `half-butterfly-sweep`
- **Steps:**
  1. From half guard, slip your top foot inside their thigh as a butterfly hook.
  2. Win the underhook and come up onto your side.
  3. Lift with the hook while pulling with the underhook, rolling them over.
- **Golden rule:** Hook and underhook on the same side. The hook lifts and the underhook steers, and one without the other goes nowhere.

### 18. Kimura Grip Sweep

- **Position:** Half guard, bottom — `half-guard`
- **Type:** `SWEEP` · **Slug:** `kimura-grip-sweep`
- **Steps:**
  1. When they post a hand, catch the figure-four on that arm.
  2. Sit up into them, keeping the grip.
  3. Roll them toward the trapped arm, which they cannot post, and come up on top.
- **Golden rule:** Roll toward the trapped arm. It is the one side they cannot base on; roll the other way and they post.

### 19. Waiter Sweep

- **Position:** Deep half guard, bottom — `half-guard`
- **Type:** `SWEEP` · **Slug:** `waiter-sweep`
- **Steps:**
  1. From deep half, reach up and put your hand under their free leg, like carrying a tray.
  2. Lift that leg and push, rolling them over your body.
  3. Come up on top as they go over.
- **Golden rule:** Lift the far leg. It is their only base, and pushing without lifting it just lets them settle again.

### 20. Butterfly Arm Drag to Back

- **Position:** Butterfly guard, seated — `butterfly-guard`
- **Type:** `TRANSITION` · **Slug:** `butterfly-arm-drag-back-take`
- **Steps:**
  1. Grab one wrist and drag the arm across your body.
  2. Shift your hips out to that side and reach around their back.
  3. Get your chest to their back and put in a hook.
- **Golden rule:** Move your hips out, not just your hands. Drag the arm without moving your hips and they just face you again.
