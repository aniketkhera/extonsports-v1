// The home page's holiday gift notice, 2026-12-17. Aniket, 17 Dec 2026: "let's create some
// promotions for christmas and new years.. also design a gift pack", then "we should start
// promoting it tomorrow - 18th. So make it start from the 18th". The spec's words (Website 5):
// "Give the gift of game time: court packs, 5% off with code HOLIDAY5", linking to the buy
// page with the gift tick on and the code filled in, from 18 Dec, club time. Aniket, 17 Dec:
// "make it upto Jan 10th Sun midnight" — the gift option, and with it this notice, runs through the
// end of Sun 10 Jan. Then "we don't need a NEWYEAR5 discount code, just HOLIDAY5 is ok" and "just run
// HOLIDAY5 thru JAN 3rd": the notice names HOLIDAY5 through 3 Jan, and from 4 to 10 Jan offers the
// gift with no code (a code that no longer works must not be on the page).
//
// DATED, LIKE THE LEAGUE BAND (lib/eptcl.ts registrationOpen): the home page revalidates hourly
// (app/page.tsx), so the notice appears within the hour after midnight on 18 Dec and goes within
// the hour after 10 Jan ends, with no deploy. Pure; app/components/HolidayGiftNotice.tsx draws it.
//
// ⚠️ NOT BEHIND PACKS_LIVE, on purpose: that switch still hides the site's standing "Court packs"
// links (Hero, Footer, sitemap), and this is the one dated exception the spec asks for — the
// buy page has been on sale since the platform's court_packs_public went on. HOLIDAY5 itself
// is a platform row (court_pack_coupons) the owner adds at go-live; until it exists, ?code=
// shows "That code isn't valid or has expired." and the list prices.

import { PACK_PATH } from './booking'

export const HOLIDAY_GIFT_CODE = 'HOLIDAY5'
/** 00:00 on 18 Dec 2026, Exton (EST, UTC−5). */
export const HOLIDAY_GIFT_FROM_MS = Date.parse('2026-12-18T00:00:00-05:00')
/** 00:00 on 4 Jan 2027, Exton: HOLIDAY5 has ended (its row runs through 3 Jan). */
export const HOLIDAY_GIFT_CODE_UNTIL_MS = Date.parse('2027-01-04T00:00:00-05:00')
/** The end of Sun 10 Jan 2027, Exton: 00:00 on 11 Jan (EST) — the gift option's last day. */
export const HOLIDAY_GIFT_UNTIL_MS = Date.parse('2027-01-11T00:00:00-05:00')

/** The code the notice names at `now`: HOLIDAY5 through 3 Jan, then none. */
export function holidayGiftCode(now: number = Date.now()): string | null {
  return now < HOLIDAY_GIFT_CODE_UNTIL_MS ? HOLIDAY_GIFT_CODE : null
}
/** The buy page with the gift tick on, and the code applied on load while there is one. */
export function holidayGiftHref(now: number = Date.now()): string {
  const code = holidayGiftCode(now)
  return code ? `${PACK_PATH}?gift=1&code=${code}` : `${PACK_PATH}?gift=1`
}
export function holidayGiftText(now: number = Date.now()): string {
  const code = holidayGiftCode(now)
  return code
    ? `Give the gift of game time: court packs, 5% off with code ${code}`
    : 'Give the gift of game time: a court pack, emailed on the day you pick'
}
export const HOLIDAY_GIFT_CTA = 'Gift a pack'

export function holidayGiftNoticeShowing(now: number = Date.now()): boolean {
  return now >= HOLIDAY_GIFT_FROM_MS && now < HOLIDAY_GIFT_UNTIL_MS
}
