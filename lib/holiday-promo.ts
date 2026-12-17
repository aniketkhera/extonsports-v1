// The home page's holiday gift notice, 2026-12-17. Aniket, 17 Dec 2026: "let's create some
// promotions for christmas and new years.. also design a gift pack", then "we should start
// promoting it tomorrow - 18th. So make it start from the 18th". The spec's words (Website 5):
// "Give the gift of game time: court packs, 5% off with code HOLIDAY5", linking to the buy
// page with the gift tick on and the code filled in, from 18 Dec, club time. Aniket, 17 Dec:
// "make it upto Jan 10th Sun midnight" — the gift option, and with it this notice, runs through the
// end of Sun 10 Jan; then "just run HOLIDAY5 thru JAN 3rd" and "gift option promotion runs thru Jan
// 3rd also, but the option to gift runs forever (without discount after the promotion period)". So
// this notice — the PROMOTION — runs 18 Dec through 3 Jan with HOLIDAY5; the gift option itself stays
// on the buy page for good (the platform's court_pack_gifts has no end date).
//
// DATED, LIKE THE LEAGUE BAND (lib/eptcl.ts registrationOpen): the home page revalidates hourly
// (app/page.tsx), so the notice appears within the hour after midnight on 18 Dec and goes within
// the hour after 3 Jan ends, with no deploy. Pure; app/components/HolidayGiftNotice.tsx draws it.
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
/** The end of 3 Jan 2027, Exton: 00:00 on 4 Jan (EST) — the promotion's last day, as HOLIDAY5's row. */
export const HOLIDAY_GIFT_UNTIL_MS = Date.parse('2027-01-04T00:00:00-05:00')

/** The buy page with the gift tick on and HOLIDAY5 applied on load. */
export const HOLIDAY_GIFT_HREF = `${PACK_PATH}?gift=1&code=${HOLIDAY_GIFT_CODE}`
export const HOLIDAY_GIFT_TEXT = `Give the gift of game time: court packs, 5% off with code ${HOLIDAY_GIFT_CODE}`
export const HOLIDAY_GIFT_CTA = 'Gift a pack'

export function holidayGiftNoticeShowing(now: number = Date.now()): boolean {
  return now >= HOLIDAY_GIFT_FROM_MS && now < HOLIDAY_GIFT_UNTIL_MS
}
