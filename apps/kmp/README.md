# BJJ Drills — Kotlin Multiplatform app

The mobile app, rewritten in Kotlin with Compose Multiplatform. One codebase holds the screens,
the networking and the logic for Android and iOS; each platform adds only a thin host.

```
shared/        everything the app is: screens, state, API client, demo data
  commonMain   shared by Android and iOS
  androidMain  OkHttp engine, SharedPreferences storage
  iosMain      Darwin engine, NSUserDefaults storage, MainViewController()
androidApp/    the Android host: MainActivity, manifest, icon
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

**iOS** needs a Mac with Xcode. The shared module builds an `XCFramework` named `Shared`
(`./gradlew :shared:linkDebugFrameworkIosSimulatorArm64`), and an iOS app shows it with
`MainViewController()`. The Xcode host project is not in the repository yet.

## Not in this build yet

- Video playback: needs a Cloudflare Stream account; the player area is a placeholder.
- Purchases: need App Store and Google Play products in RevenueCat.
- Sign in with Apple: the API supports it; the app has Google only, and iOS has neither yet.
- Push reminders and offline downloads.
