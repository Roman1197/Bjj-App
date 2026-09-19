# BJJ App — mobile (Expo)

One codebase for iOS and Android. Athlete and coach experiences share the same app; the
coach tools appear when the signed-in user has an `OWNER`/`COACH` membership in an academy.

```bash
pnpm install
pnpm --filter @bjj/shared build     # the app imports types from here
pnpm --filter @bjj/mobile dev       # then press i / a, or scan with Expo Go
```

Point the app at your API in `app.json` → `expo.extra.apiUrl`
(use your machine's LAN IP, not `localhost`, when running on a physical phone).

## What's here

| Path | Purpose |
|---|---|
| `app/_layout.tsx` | Query client, session restore from SecureStore, RevenueCat init |
| `app/(tabs)/index.tsx` | Technique library — filters, infinite scroll, lock badges |
| `app/technique/[slug].tsx` | Detail + player; consumes a **playback ticket** or falls back to the free preview |
| `app/paywall.tsx` | RevenueCat packages, restore purchases, store-required legal copy |
| `app/(tabs)/train.tsx` | Training log + streaks — the daily-return surface |
| `src/api/client.ts` | Fetch wrapper with **single-flight** refresh-token rotation |
| `src/api/queries.ts` | TanStack Query hooks, typed from `@bjj/shared` |
| `src/billing/purchases.ts` | Purchase → wait for the server to confirm the entitlement |
| `src/auth/session.ts` | Tokens in Keychain/Keystore via expo-secure-store |

## Status

This is a **working scaffold**, not a finished app. The screens above are real and typecheck
clean against the live API contract (`pnpm --filter @bjj/mobile typecheck`), but they have not
been run on a simulator or device yet, and these are still to do:

- Sign in with Apple / Google buttons wired to `POST /auth/social` (the endpoint is done)
- Coach screens: roster, assignment creation, per-athlete progress
- Programs browse/detail and lesson progress reporting
- Offline downloads, MMKV query-cache persistence, push notification registration

## Rules this app follows

1. **The server decides what unlocks.** `entitlement.tier` from `/me` drives the UI; if the
   API refuses to issue a playback ticket, nothing in the client can play the video.
2. **Locked content is shown, not hidden.** Lock badges and countdowns are the conversion surface.
3. **One refresh at a time.** Parallel 401s must not each rotate the refresh token — the
   server treats that as token theft and revokes the session.
4. **No secrets in the bundle.** Only the RevenueCat *public* SDK keys and the API URL.
