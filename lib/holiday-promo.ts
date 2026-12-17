// The home page's holiday gift notice, 2026-12-17. Aniket, 17 Dec 2026: "let's create some
// promotions for christmas and new years.. also design a gift pack", then "we should start
// promoting it tomorrow - 18th. So make it start from the 18th". The spec's words (Website 5):
// "Give the gift of game time: court packs, 5% off with code HOLIDAY5", linking to the buy
// page with the gift tick on and the code filled in, from 18 Dec, club time. Aniket, 17 Dec:
// "make it upto Jan 10th Sun midnight" — the gift option, and with it this notice, runs through the
// end of Sun 10 Jan. HOLIDAY5 ends with 3 Jan, so from 00:00 on 4 Jan the notice names NEWYEAR5
// (5% too, 1–14 Jan): the same discount for a gift bought 4–10 Jan.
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
export const NEW_YEAR_GIFT_CODE = 'NEWYEAR5'
/** 00:00 on 18 Dec 2026, Exton (EST, UTC−5). */
export const HOLIDAY_GIFT_FROM_MS = Date.parse('2026-12-18T00:00:00-05:00')
/** 00:00 on 4 Jan 2027, Exton: HOLIDAY5 has ended (its row runs through 3 Jan), NEWYEAR5 takes over. */
export const HOLIDAY_GIFT_SWITCH_MS = Date.parse('2027-01-04T00:00:00-05:00')
/** The end of Sun 10 Jan 2027, Exton: 00:00 on 11 Jan (EST) — the gift option's last day. */
export const HOLIDAY_GIFT_UNTIL_MS = Date.parse('2027-01-11T00:00:00-05:00')

/** The code the notice names at `now`: HOLIDAY5 through 3 Jan, NEWYEAR5 after. */
export function holidayGiftCode(now: number = Date.now()): string {
  return now < HOLIDAY_GIFT_SWITCH_MS ? HOLIDAY_GIFT_CODE : NEW_YEAR_GIFT_CODE
}
/** The buy page with the gift tick on and that code applied on load. */
export function holidayGiftHref(now: number = Date.now()): string {
  return `${PACK_PATH}?gift=1&code=${holidayGiftCode(now)}`
}
export function holidayGiftText(now: number = Date.now()): string {
  return `Give the gift of game time: court packs, 5% off with code ${holidayGiftCode(now)}`
}
export const HOLIDAY_GIFT_CTA = 'Gift a pack'

export function holidayGiftNoticeShowing(now: number = Date.now()): boolean {
  return now >= HOLIDAY_GIFT_FROM_MS && now < HOLIDAY_GIFT_UNTIL_MS
}
