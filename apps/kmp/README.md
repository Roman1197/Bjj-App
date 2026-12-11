# BJJ Drills — Kotlin Multiplatform app

The mobile app, rewritten in Kotlin with Compose Multiplatform. One codebase holds the screens,
the networking and the logic for Android and iOS; each platform adds only a thin host.

```
shared/        everything the app is: screens, state, API client, demo data
  commonMain   shared by Android and iOS
  androidMain  OkHttp engine, SharedPreferences storage
  iosMain      Darwin engine, NSUserDefaults storage, MainViewController()
androidApp/    the Android host: MainActivity, manifest, icon
iosApp/        the iOS host: Xcode project, two Swift files, Info.plist
```

## Install it on an Android phone

Every push that touches `apps/kmp` builds an APK in GitHub Actions (the **Android** workflow).

- **Easiest, on the phone:** open the repository's **Releases**, then **Android preview**, and
  download `bjj-drills.apk`. It always holds the newest build. Android asks once to allow
  installs from your browser.
- **From a specific build:** open the workflow run in the **Actions** tab and download the
  `bjj-drills-apk` artifact (a zip with the APK inside).

Preview APKs are signed with a fixed key that is committed on purpose (`androidApp/debug.keystore`),
so each new build installs over the last one without uninstalling. A store release gets its own
key, kept out of the repository.

## Two ways to use it

**Explore with demo data.** The first button on the sign-in screen. The app runs against a
complete demo gym built into the app: 16 techniques, 3 programs, nine members, past classes and
a weekly timetable. It follows the API's rules (plan locks, early access, attendance counts), and
the Plans screen lets you switch between FREE, PRO and ELITE to see what each opens. Nothing
leaves the phone, and it resets when the app closes.

**Your own server.** Run the backend on a computer (`pnpm stack:up` at the repository root),
put the phone on the same wifi, and enter the computer's address on the sign-in screen, for
example `192.168.1.10:3000`. The app adds `http://` and `/v1` itself. Cleartext HTTP is allowed
in preview builds for exactly this; a store build should point at an HTTPS API.

On a server you can **create an account** (name, email, password, belt), **continue with
Google**, and reset a **forgotten password** with a code sent by email; on the local stack
the email lands in Mailpit at `http://<computer>:8025`. Google needs a client ID at build
time; see [Accounts](../../README.md#accounts-sign-up-google-forgotten-passwords).

The link under it, **Explore as admin**, opens the same demo with everything unlocked and the
Coach tab reaching every gym, the way an admin account sees a real server.

## Drill animations

Positions (Library → Positions) and the core techniques show an animated drill: two figures,
you in blue and your partner in white, moving step by step with the step's explanation under
them and a still picture of every step to tap through. The poses live in
[`drills/drills.json`](drills/README.md); see that README to add or change one.

## Languages

English, Portuguese (Brazil), Spanish, Russian and Hebrew. The app follows the phone's language
and falls back to English; Me (and the sign-in screen) has a switch. Hebrew mirrors the whole
layout right to left. The text lives in `shared/src/commonMain/kotlin/app/bjjdrills/i18n/`: `En.kt`
is the reference, and every language implements all of `Strings`, so a missing translation is a
compile error.

Built-in content is translated too: the demo's techniques, programs and classes, and every drill's
title and captions (`i18n/Content.kt`, keyed by the English text; a test fails if any is missing).
Content that comes from a server is shown as the server sends it, in English, until the API
serves translations.

## Build it yourself

Needs JDK 17+ and the Android SDK (Android Studio installs both).

```bash
cd apps/kmp
./gradlew :shared:testDebugUnitTest      # unit tests for the shared code
./gradlew :androidApp:assembleDebug      # → androidApp/build/outputs/apk/debug/
./gradlew :androidApp:installDebug       # straight onto a connected phone
```

## The all-access test build

`./gradlew :androidApp:assembleDebug -PallAccess=true` builds **BJJ All Access**: the same app,
opening straight into the demo as admin, with every technique, program and early-access item
unlocked. It has its own application ID, so it installs next to the normal app. CI builds it on
every push and puts it on the *Android preview* release as `bjj-drills-all-access.apk`.

The demo (in both builds) carries the whole curriculum: all 600 techniques from
`docs/curriculum`, with their positions, steps and golden rules, exported into
`shared/.../data/CurriculumData.kt` by `pnpm --filter @bjj/api curriculum:export`.

## iOS

The same code runs on iPhone. `iosApp/` is the whole iOS-specific part: two short Swift files
that open a window and show `MainViewController()` from the shared module, an Info.plist, and
the Xcode project. Every screen, every string in all five languages, the networking and the
demo data come from `shared/`.

```
iosApp/
  iosApp.xcodeproj         open this in Xcode
  iosApp/iOSApp.swift      the app's entry point
  iosApp/ContentView.swift puts the Compose UI on screen
  Configuration/Config.xcconfig   team ID, bundle ID, version
```

**On a Mac** (Xcode 15 or newer, JDK 17):

1. Open `apps/kmp/iosApp/iosApp.xcodeproj` in Xcode.
2. Pick an iPhone simulator and press Run. The first build takes several minutes: the
   "Compile Kotlin Framework" step runs Gradle to build the shared code for iOS.
3. For your own iPhone: set `TEAM_ID` in `Configuration/Config.xcconfig` to your Apple
   Developer team (a free Apple ID works for your own device, for 7 days at a time), plug the
   phone in, pick it and press Run.

**Without a Mac:** every push that touches `apps/kmp` runs the **iOS** workflow on a GitHub
macOS runner. It runs the shared tests on the iOS simulator, builds the app, launches it in a
simulator and keeps a screenshot. The run's `ios-simulator` artifact has the screenshot and
`BJJDrills-simulator.zip`, a simulator build. Installing on a real iPhone needs signing with
an Apple Developer account, which CI does not have yet.

## Not in this build yet

- Video playback: needs a Cloudflare Stream account; the player area is a placeholder.
- Purchases: need App Store and Google Play products in RevenueCat.
- Sign in with Apple: the API supports it; the app has Google on Android only, and iOS has neither yet.
- iOS: the swipe-from-the-edge back gesture; use the ← in the top bar.
- TestFlight / App Store builds: need an Apple Developer account and signing secrets in CI.
- Push reminders and offline downloads.
