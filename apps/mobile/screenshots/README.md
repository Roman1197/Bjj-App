# Screen checks

Renders every screen in a headless browser at phone size, screenshots it, and reports layout
problems. It imports the **real** screen components — not a mockup — with `react-native-web`
standing in for `react-native` and small stubs for the native modules (router, video, secure
store, purchases).

```bash
pnpm --filter @bjj/api dev                       # the screens fetch real data
pnpm --filter @bjj/mobile screens                # → screenshots/shots/*.png
WIDTH=375 OUT=shots375 pnpm --filter @bjj/mobile screens   # narrow phone
```

It signs in through the API and derives every id it needs (academy, athlete, class, lesson)
from the responses, so there is no database fixture to maintain. Override with `API_URL`,
`EMAIL`, `PASSWORD`, `WIDTH`, `OUT`, `PORT`, `CHROME_PATH`.

## What it catches

- Layout collapse — it found the technique filter row squeezed to an 18px sliver with the
  list drawn over it, which no test or typecheck could see
- Tap targets under 44pt (Apple's minimum) — it found every segmented control at 31px
- Horizontal overflow and clipped text, at any width you pass
- Runtime errors and failed requests on first render
- Empty states, because it renders whatever the API actually returns

Exits non-zero when any screen is flagged, so CI can run it.

## What it does NOT catch

**This is not a device.** `react-native-web` approximates the native renderer: fonts, shadows,
safe-area insets, keyboard behaviour, scroll physics, gestures and every native component
differ. A clean run means the layout is sane, not that the screen looks right on a phone.

Long-press menus, video playback and purchases are stubbed, so those paths are unexercised.
Run the app on a real device before shipping anything that matters.
