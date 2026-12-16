# closing-demo: the closing screen, filmed

The screen every TV shows around the last booking of the day (`app/components/ClosingScreen.tsx`,
2026-12-15) on the real pages of this site, with a made-up evening behind them. Aniket sees it
working here before it goes on any TV.

```
npm run build
npm run start -- -p 3141 -H 127.0.0.1
node scripts/closing-demo/record.mjs --out <dir>            # the films and the stills
node scripts/closing-demo/record.mjs --out <dir> --stills   # only the stills
node scripts/closing-demo/record.mjs --out <dir> cricket    # only what starts with "cricket"
node scripts/closing-demo/check.mjs                         # the rules, in a real browser (~9 min)
```

- `stub.mjs` is the platform's side: bookings, the offer to extend, and the closing answers for a
  moment in time. The code is `1234567` and opens nothing. Its closing answers are held against
  the shared contract by `app/components/closing-pure.test.mjs`.
- `tv.mjs` opens a page as the sets do: 1280x720 at 1.5, a made-up board key in the fragment, the
  browser's clock set to the evening of Tue 15 Dec 2026 and running. The browser can reach this
  computer and nothing else, so nothing is ever asked of the real platform.
- The evening: a private hire on cricket lane 2 is the last booking, to 10 PM. Reception, badminton
  and cricket may show the digits; the vestibule and the exit door may not. Reception, the vestibule
  and the exit door start at 9:55, the court TVs at 10:00, so as not to cover their codes to
  extend a booking before the booking has ended.
- ⚠️ Those codes do not stop at the end. For 10 minutes more the court TV's board says "YOUR TIME
  IS UP. Scan now to keep playing", and they can still be paid for. After the last booking of the
  day the closing screen covers them (`cricket-around-10.00` shows the moment). To be decided by
  Aniket before it is switched on.
- Playwright is not this site's dependency. It is loaded from `TV_FIT_FROM` (by default
  `~/orangish-app`), as `scripts/tv-fit` does. Films need `ffmpeg`.

Nothing here ships: no page imports it, and a test says so.

**What it does not prove:** how the sets themselves draw it. Headless Chromium is not the VIZIOs'
SmartCast browser or the Fire TV's Silk.
