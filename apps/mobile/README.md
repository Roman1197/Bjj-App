# BJJ App — mobile (Expo)

One codebase for iOS and Android. Athlete and coach experiences share the same app; the
coach tools appear when the signed-in user has an `OWNER`/`COACH` membership in an academy.

```bash
pnpm install
pnpm --filter @bjj/shared build     # the app imports types from here
pnpm --filter @bjj/mobile dev       # then press i / a, or scan with Expo Go
```

The API address resolves itself: in development the app reuses the host your phone used to
reach the Expo dev server (`Constants.expoConfig.hostUri`) with the API's port, so there is no
LAN IP to paste anywhere. `EXPO_PUBLIC_API_URL` overrides it for staging or production, and
`expo.extra.apiPort` changes the port. See `src/api/base-url.ts`.

## What's here

| Path | Purpose |
|---|---|
| `app/_layout.tsx` | Query client, session restore from SecureStore, RevenueCat init |
| `app/(tabs)/index.tsx` | Library — Techniques / Programs toggle, filters, infinite scroll, lock badges |
| `app/technique/[slug].tsx` | Detail + player; consumes a **playback ticket** or falls back to the free preview |
| `app/programs/[slug]/index.tsx` | Program detail — curriculum, progress, enrol/continue, lock states |
| `app/programs/[slug]/lesson/[lessonId].tsx` | Lesson player; reports watch position, prev/next, mark done |
| `app/paywall.tsx` | RevenueCat packages, restore purchases, store-required legal copy |
| `app/(tabs)/train.tsx` | Training log + streaks, plus **assignments from your coach** |
| `app/(tabs)/coach.tsx` | Coach dashboard — who has gone quiet, open assignments, invite code. Tab appears only for `OWNER`/`COACH` |
| `app/coach/roster/[academyId].tsx` | Full roster, sortable, filterable to inactive athletes |
| `app/coach/athlete/[academyId]/[athleteId].tsx` | One athlete: training history, program progress, their assignments |
| `app/coach/assignments/[academyId].tsx` | Assignments set, with cohort completion bars |
| `app/coach/attendance/[academyId]/index.tsx` | Today's timetabled classes, one tap to their register; classes held; start an unscheduled class |
| `app/coach/timetable/[academyId].tsx` | The weekly timetable — add a class on several days at once, long-press to remove |
| `app/coach/attendance/[academyId]/[classId].tsx` | The register — tap a name to mark present, long-press for late/absent/excused |
| `app/coach/assign.tsx` | Assign a technique or program to one athlete or the whole gym |
| `app/coach/create-academy.tsx` | Create an academy (makes you its `OWNER`) |
| `src/api/client.ts` | Fetch wrapper with **single-flight** refresh-token rotation |
| `src/api/queries.ts` | TanStack Query hooks, typed from `@bjj/shared` |
| `src/billing/purchases.ts` | Purchase → wait for the server to confirm the entitlement |
| `src/auth/session.ts` | Tokens in Keychain/Keystore via expo-secure-store |
| `src/auth/social.ts` | Sign in with Apple / Google → `POST /auth/social`. Hidden where the provider cannot run |

## Sign in with Apple and Google

The buttons appear only where they can work, so the screen is never broken, just shorter:

| | Expo Go | Development / store build | Browser |
|---|---|---|---|
| Apple | iPhone only, after the API allows Expo Go (below) | iOS | — |
| Google | — (native module Expo Go does not ship) | iOS and Android, once the client ids are set | — |

**Apple.** No keys needed. In the Apple Developer portal, enable *Sign in with Apple* on the
App ID `app.bjjdrills.mobile`. The API takes tokens issued to the ids in `APPLE_CLIENT_IDS`.
To try it from Expo Go on an iPhone, add Expo Go's id **for local testing only**:

```bash
APPLE_CLIENT_IDS=app.bjjdrills.mobile,host.exp.Exponent pnpm stack:up
```

**Before the App Store: revoking on deletion.** App Review requires that deleting an account
revokes its Apple sign-in. In the Apple Developer portal, under *Keys*, create a key with
*Sign in with Apple* enabled and download the `.p8` (Apple lets you download it only once).
Give the API its team id, key id and contents:

```bash
APPLE_TEAM_ID=ABCDE12345     # top right of the developer portal
APPLE_KEY_ID=XYZ987WVU1      # shown next to the key
APPLE_PRIVATE_KEY_PEM="$(awk '{printf "%s\\n", $0}' AuthKey_XYZ987WVU1.p8)"
```

From then on, each Apple sign-in stores a token the API revokes when the account is deleted.
Sign-ins from before the key was set, and from Expo Go, have none: they are counted as
`untracked` in the deletion's audit log entry, and the person can remove the app themselves
under *Settings → Apple ID → Sign in with Apple*.

**Google.** In Google Cloud Console → *APIs & Services → Credentials*, create three OAuth client
ids: **Web**, **iOS** (bundle id `app.bjjdrills.mobile`) and **Android** (package
`app.bjjdrills.mobile` plus the SHA-1 of your signing key: `eas credentials` shows it). Then:

```bash
# the app — inlined at build time, so set them for `eas build` / `expo run:*`
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=…apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=…apps.googleusercontent.com
# the API — the web id is the token's audience on both platforms
GOOGLE_CLIENT_IDS=<web id>,<ios id>
```

`app.config.js` adds Google's native setup to the build only when the iOS id is set, so a
build without it has no Google button rather than one that crashes.

## Status

The screens above are real, typecheck clean against the live API contract, and the whole app
**bundles** (`expo export --platform ios` produces a Hermes bundle, which is what catches broken
imports and bad route paths). They have not been run on a simulator or device yet.

Still to do:

- Coach: edit/cancel an assignment, promote a member to coach (`PATCH .../members` exists)
- Athlete-facing view of their own attendance (the coach-facing side is done)
- Offline downloads, MMKV query-cache persistence, push notification registration

## Coach UI rules

1. **Least active first.** The roster's default sort surfaces who has stopped showing up, not
   who trains most. A coach opens this to find the person about to quit.
2. **Hiding the Coach tab is convenience, not security.** Every coach endpoint re-checks the
   caller's membership in *that* academy on every request, so a hidden tab is a nicety and the
   API is the boundary.
3. **Per-athlete progress, always.** A gym-wide assignment is one shared record; the app marks
   progress through the athlete's own completion row so one person finishing never clears it
   for everyone.
4. **Two kinds of "no".** `UPGRADE_REQUIRED` opens the paywall; `EARLY_ACCESS_ONLY` shows a
   date, because waiting fixes it and a generic paywall would be a lie.
5. **Never lose the register.** The attendance screen batches taps and saves once, but also
   flushes on unmount — a coach who hits back mid-class must not lose the room.

## Rules this app follows

1. **The server decides what unlocks.** `entitlement.tier` from `/me` drives the UI; if the
   API refuses to issue a playback ticket, nothing in the client can play the video.
2. **Locked content is shown, not hidden.** Lock badges and countdowns are the conversion surface.
3. **One refresh at a time.** Parallel 401s must not each rotate the refresh token — the
   server treats that as token theft and revokes the session.
4. **No secrets in the bundle.** Only the RevenueCat *public* SDK keys and the API URL.
