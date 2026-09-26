# Brown Belt — Batch 05: Takedowns

20 takedowns, entries and concepts: sacrifice throws, leg entanglement entries from standing,
and the grip, distance and chain skills that decide who gets their takedown at all.

Every record carries the four authored fields (name, position, steps, golden rule) and the
metadata needed to seed it. See [README.md](README.md) for the format and the schema mapping.

| #   | Technique                             | Type       | Position | Slug                         |
| --- | ------------------------------------- | ---------- | -------- | ---------------------------- |
| 1   | Hikikomi Gaeshi (Pulling Reversal)    | TAKEDOWN   | standing | `hikikomi-gaeshi`            |
| 2   | Obi Tori Gaeshi (Belt Grab Reversal)  | TAKEDOWN   | standing | `obi-tori-gaeshi`            |
| 3   | Kosoto to Uchi Mata                   | TAKEDOWN   | standing | `kosoto-to-uchi-mata`        |
| 4   | De Ashi to Harai Tsurikomi Ashi       | TAKEDOWN   | standing | `de-ashi-to-harai-tsurikomi` |
| 5   | Ken-Ken Uchi Mata (Hopping Uchi Mata) | TAKEDOWN   | standing | `ken-ken-uchi-mata`          |
| 6   | Te Guruma (Hand Wheel)                | TAKEDOWN   | standing | `te-guruma`                  |
| 7   | Head Drag                             | TAKEDOWN   | standing | `head-drag`                  |
| 8   | Whizzer Counter                       | TAKEDOWN   | standing | `whizzer-counter`            |
| 9   | Snap Down to D'Arce Entry             | TRANSITION | standing | `snap-down-to-darce`         |
| 10  | Shot to Leg Entanglement              | TRANSITION | standing | `shot-to-leg-entanglement`   |
| 11  | Guard Pull to Ashi Garami             | TRANSITION | standing | `guard-pull-to-ashi`         |
| 12  | Grip Fighting in the Gi               | CONCEPT    | standing | `gi-grip-fighting`           |
| 13  | Hand Fighting Without the Gi          | CONCEPT    | standing | `nogi-hand-fighting`         |
| 14  | Kuzushi in Standing                   | CONCEPT    | standing | `kuzushi-standing`           |
| 15  | Takedown Setups                       | CONCEPT    | standing | `takedown-setups`            |
| 16  | Chain Wrestling                       | CONCEPT    | standing | `chain-wrestling`            |
| 17  | Takedown to Pass                      | CONCEPT    | standing | `takedown-to-pass`           |
| 18  | Distance Management                   | CONCEPT    | standing | `distance-management`        |
| 19  | When to Pull Guard, When to Wrestle   | CONCEPT    | standing | `pull-guard-or-wrestle`      |
| 20  | Takedown Defense System               | ESCAPE     | standing | `takedown-defense-system`    |

All 20 are `level: ADVANCED`. Types: 8 `TAKEDOWN`, 8 `CONCEPT`, 3 `TRANSITION`, 1 `ESCAPE`. All are `ruleset: BOTH` except #2, #12 (`GI`); #13 (`NOGI`).

**Sacrifice throws need a partner who can roll.** None involve slamming, driving someone onto
their head, or kani basami, which IBJJF prohibits.

**Takedown defense finally has a record here (#20).** It's typed `ESCAPE` because the schema
has no `DEFENSE` type; see the README.

---

## Throws and Entries

### 1. Hikikomi Gaeshi (Pulling Reversal)

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `hikikomi-gaeshi`
- **Steps:**
  1. Grip their belt or back over their shoulder.
  2. Sit back and hook their inner thigh with your foot.
  3. Roll back and throw them over you, following to the top.
- **Golden rule:** Sit close. Like every sacrifice throw, falling away from them loses it.

### 2. Obi Tori Gaeshi (Belt Grab Reversal)

- **Position:** Standing — `standing` · **Ruleset:** `GI`
- **Type:** `TAKEDOWN` · **Slug:** `obi-tori-gaeshi`
- **Steps:**
  1. Reach over their back and grip their belt.
  2. Sit and fall to your side, pulling them over your body.
  3. Roll to the top or take their back.
- **Golden rule:** The belt grip does the pulling. Fall with them attached, not away.

### 3. Kosoto to Uchi Mata

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `kosoto-to-uchi-mata`
- **Steps:**
  1. Attack kosoto gari.
  2. When they step forward to escape, their weight comes forward.
  3. Turn in for uchi mata.
- **Golden rule:** Commit to the first throw. Their defense to a real attack is the next throw.

### 4. De Ashi to Harai Tsurikomi Ashi

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `de-ashi-to-harai-tsurikomi`
- **Steps:**
  1. Attack de ashi barai.
  2. When they pull their foot back, lift them.
  3. Sweep with harai tsurikomi ashi.
- **Golden rule:** Foot sweeps chain into foot sweeps. Their escape step is the next target.

### 5. Ken-Ken Uchi Mata (Hopping Uchi Mata)

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `ken-ken-uchi-mata`
- **Steps:**
  1. Enter for uchi mata with your leg between theirs.
  2. Hop on your standing leg to follow them as they resist.
  3. Finish when their base breaks.
- **Golden rule:** Keep your head up while you hop. Diving head first after the throw is how both of you get hurt.

### 6. Te Guruma (Hand Wheel)

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `te-guruma`
- **Steps:**
  1. Reach between their legs from the inside and wrap one thigh.
  2. Lift the leg and turn them.
  3. Land them on their side.
- **Golden rule:** Turn them to their side; never lift and drop. Lifting throws become slams in a single mistake.

### 7. Head Drag

- **Position:** Standing — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `head-drag`
- **Steps:**
  1. From a collar tie, pull their head across your body.
  2. Step out to the side as they stumble.
  3. Circle behind them and take them down.
- **Golden rule:** Move out of the way as you pull, the same as the gi collar drag.

### 8. Whizzer Counter

- **Position:** Standing, countering a single leg — `standing`
- **Type:** `TAKEDOWN` · **Slug:** `whizzer-counter`
- **Steps:**
  1. When they shoot a single, overhook their arm deep (the whizzer).
  2. Drive your hips down and into them.
  3. Turn them to the mat as they lose the leg.
- **Golden rule:** Hips down into them. A whizzer with your hips back is just an arm hug.

### 9. Snap Down to D'Arce Entry

- **Position:** Standing — `standing`
- **Type:** `TRANSITION` · **Slug:** `snap-down-to-darce`
- **Steps:**
  1. Snap their head down.
  2. As they come up, feed your arm under their armpit into the D'Arce grip.
  3. Go to the mat and finish.
- **Golden rule:** The snap puts their head where the D'Arce needs it.

### 10. Shot to Leg Entanglement

- **Position:** Standing — `standing`
- **Type:** `TRANSITION` · **Slug:** `shot-to-leg-entanglement`
- **Steps:**
  1. Shoot as for a single leg.
  2. Instead of finishing, sit down and trap the leg between yours.
  3. Settle into ashi garami.
- **Golden rule:** The shot and the leg entanglement start the same way. Sit when they sprawl.

### 11. Guard Pull to Ashi Garami

- **Position:** Standing — `standing`
- **Type:** `TRANSITION` · **Slug:** `guard-pull-to-ashi`
- **Steps:**
  1. Get a grip on their leg or collar.
  2. Sit down with one foot on their hip.
  3. Enter ashi garami as you land.
- **Golden rule:** Pull into the leg, not away from it. A guard pull that lands far away is just sitting down.

---

## Standing Concepts

### 12. Grip Fighting in the Gi

- **Position:** Standing — `standing` · **Ruleset:** `GI`
- **Type:** `CONCEPT` · **Slug:** `gi-grip-fighting`
- **Steps:**
  1. Get your grips before they get theirs.
  2. Break their grips by stripping against the thumb.
  3. Attack from your grips, not theirs.
- **Golden rule:** The first good grip decides the exchange. Fight for it before you think about the throw.

### 13. Hand Fighting Without the Gi

- **Position:** Standing — `standing` · **Ruleset:** `NOGI`
- **Type:** `CONCEPT` · **Slug:** `nogi-hand-fighting`
- **Steps:**
  1. Win inside ties and wrist control.
  2. Take away their collar tie and underhooks.
  3. Shoot from your own ties.
- **Golden rule:** Win the hands first. Takedowns come from ties.

### 14. Kuzushi in Standing

- **Position:** Standing — `standing`
- **Type:** `CONCEPT` · **Slug:** `kuzushi-standing`
- **Steps:**
  1. Push and pull until their weight commits over one foot.
  2. Attack that foot with a sweep, or the other side with a throw.
  3. Move them first, then throw.
- **Golden rule:** Off-balance first. A balanced opponent can't be thrown.

### 15. Takedown Setups

- **Position:** Standing — `standing`
- **Type:** `CONCEPT` · **Slug:** `takedown-setups`
- **Steps:**
  1. Change levels without shooting to make them react.
  2. Fake one attack to open the other.
  3. Shoot when they react.
- **Golden rule:** The reaction is the setup. Shooting at someone who has not reacted meets a sprawl.

### 16. Chain Wrestling

- **Position:** Standing — `standing`
- **Type:** `CONCEPT` · **Slug:** `chain-wrestling`
- **Steps:**
  1. Start with the single.
  2. Switch to the double when they turn.
  3. Switch to the high crotch when they sprawl.
- **Golden rule:** Every defense opens another shot. Don't stop after one.

### 17. Takedown to Pass

- **Position:** Standing to top — `standing`
- **Type:** `CONCEPT` · **Slug:** `takedown-to-pass`
- **Steps:**
  1. Finish the takedown already past their legs.
  2. Land in side control or on the back, not in their guard.
  3. Keep your weight on them through the landing.
- **Golden rule:** Land past the legs. A takedown that lands in their guard has only earned you a guard to pass.

### 18. Distance Management

- **Position:** Standing — `standing`
- **Type:** `CONCEPT` · **Slug:** `distance-management`
- **Steps:**
  1. Know your ranges: outside, hand fighting and clinch.
  2. Choose the range where your game works.
  3. Control the range: don't let them choose it.
- **Golden rule:** Every takedown has a range. Fight at yours.

### 19. When to Pull Guard, When to Wrestle

- **Position:** Standing — `standing`
- **Type:** `CONCEPT` · **Slug:** `pull-guard-or-wrestle`
- **Steps:**
  1. Know the rules: points, penalties and what counts as a takedown.
  2. Know your game: which is better, your guard or your top?
  3. Choose before the match starts, not during the grip fight.
- **Golden rule:** Decide in advance. Indecision on the feet gives them the takedown.

### 20. Takedown Defense System

- **Position:** Standing, defending — `standing`
- **Type:** `ESCAPE` · **Slug:** `takedown-defense-system`
- **Steps:**
  1. Stop the shot at your hands first: downblock their head or shoulder.
  2. If they get in, sprawl your hips back and down.
  3. If they get a leg, whizzer and turn.
- **Golden rule:** Hands, hips, whizzer, in that order. Each layer backs up the one before it.
