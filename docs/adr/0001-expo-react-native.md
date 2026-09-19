# ADR 0001 — Expo (React Native) for iOS and Android

**Status:** accepted · **Date:** 2026-09-19

## Context
The app must ship on iOS and Android with a small team. Content (video, technique data) is
the expensive part of this product; every hour spent writing the same screen twice is an hour
not spent filming or tagging techniques.

## Decision
One React Native codebase managed by Expo, with expo-router for navigation and TypeScript
throughout. The same language and the same Zod schemas as the backend.

## Consequences
- **Good:** one screen, two platforms. OTA updates for JS-only fixes. Native modules for
  video, IAP and Apple sign-in exist as maintained config plugins.
- **Good:** the mobile app imports the API's request/response types directly, so a breaking
  API change fails the app's typecheck in CI instead of at runtime.
- **Bad:** anything that needs a custom native module means a development build (not Expo Go)
  and a slower loop. Accepted — we already need a dev build for IAP.
- **Bad:** peak performance ceiling is below native. Irrelevant for a catalog-and-video app.
- **Escape hatch:** Expo prebuild produces real `ios/` and `android/` projects, so this is
  not a one-way door.

## Rejected
- **Native Swift + Kotlin:** roughly 2× the UI work and two hiring profiles.
- **Flutter:** good, but the backend is TypeScript; sharing the validation contract with Dart
  would mean code generation and a second source of truth.
