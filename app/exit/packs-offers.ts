/* THE PACKS PANEL'S DATED LINES, THE PURE HALF (2026-12-17).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, 17 Dec 2026: "let's create some promotions for christmas and new years.. also design
   a gift pack for people who want to gift a 5 or 10 pack", then "and New year till Jan 14th",
   then "we should start promoting it tomorrow - 18th. So make it start from the 18th".

   So the vestibule's court packs panel (PacksHero.tsx) carries, on its own clock:
     · HOLIDAY5, 5% off any pack online, from Fri 18 Dec through Sun 3 Jan;
     · NEWYEAR5, 5% off, from Mon 4 Jan through Thu 14 Jan. The code itself runs from 1 Jan
       (the gift-packs spec), so 1–3 Jan has two good codes; the wall shows ONE code at a
       time and keeps HOLIDAY5 until it ends, because a second code beside it is a coin
       toss for whoever reads it;
     · the gift line, "Gift a pack: extonsports.com/court-packs", for as long as the gift
       option is on sale: 18 Dec through Sun 10 Jan (locations.features.court_pack_gifts).

   THE COUPONS ARE court_pack_coupons ROWS ON THE PLATFORM, added there at go-live (read live
   17 Dec 2026: neither row exists yet). This list only repeats them. If a row's dates or
   percentage change, change this the same day: a wall that quotes a code that does not work
   is worse than none. Coupons are online only (channel 'online', as every Exton code is), so
   the band says "online".

   ALL DATES ARE EXTON'S (America/New_York). Every boundary here falls in EST (UTC-5), so each
   is written as the UTC instant of that local midnight, and packs-offers.test.mjs checks each
   one against the club's time zone. `until` is the first instant the line is DOWN (exclusive),
   as DIWALI2026's valid_until was.

   A line joins and leaves on the SCREEN's clock (useTick in PacksHero.tsx), as the Diwali band
   did: a set stays up for days between reloads, and an offer that has ended must not still be
   on the wall the next morning. `now` 0 is the ticker's server snapshot, and shows nothing, so
   the server render and the first client render agree. */

export type PackCoupon = {
  /** As typed into the buy form's coupon box. */
  code: string;
  percentOff: number;
  /** First instant the wall shows it (UTC). */
  from: string;
  /** First instant it is gone (UTC, exclusive). */
  until: string;
  /** Its last day, as the band says it. */
  untilWords: string;
  /** The gold chip beside NEW, before " · 5% off". */
  chip: string;
  /** The band's lead-in, in the chip's style. */
  lead: string;
};

/** In date order, one at a time: the first whose window holds `now` is the one shown. */
export const PACK_COUPONS: readonly PackCoupon[] = [
  {
    code: "HOLIDAY5",
    percentOff: 5,
    from: "2026-12-18T05:00:00Z", // Fri 18 Dec, 00:00 Exton
    until: "2027-01-04T05:00:00Z", // through Sun 3 Jan
    untilWords: "Sun, Jan 3",
    chip: "Holidays",
    lead: "Holiday offer",
  },
  {
    code: "NEWYEAR5",
    percentOff: 5,
    from: "2027-01-04T05:00:00Z", // Mon 4 Jan, 00:00 Exton (HOLIDAY5 holds the wall 1–3 Jan)
    until: "2027-01-15T05:00:00Z", // through Thu 14 Jan
    untilWords: "Thu, Jan 14",
    chip: "New Year",
    lead: "New Year offer",
  },
];

/** The gift option's sale window (the platform's court_pack_gifts feature): 18 Dec through Sun 10 Jan
 *  (Aniket, 17 Dec: "make it upto Jan 10th Sun midnight"; it was through 3 Jan). From 4 Jan the band
 *  beside it shows NEWYEAR5, the same 5%. */
export const GIFT_LINE = {
  from: "2026-12-18T05:00:00Z",
  until: "2027-01-11T05:00:00Z", // 00:00 on Mon 11 Jan, Exton
  /** What the wall prints. Typed, not scanned: the panel's code stays on /packs, for good. */
  words: "extonsports.com/court-packs",
} as const;

const within = (now: number, from: string, until: string): boolean =>
  now > 0 && now >= Date.parse(from) && now < Date.parse(until);

/** The coupon the panel shows at `now`, or null for none. */
export function couponAt(now: number, list: readonly PackCoupon[] = PACK_COUPONS): PackCoupon | null {
  return list.find((c) => within(now, c.from, c.until)) ?? null;
}

/** Whether the gift line is up at `now`. */
export function giftLineAt(now: number): boolean {
  return within(now, GIFT_LINE.from, GIFT_LINE.until);
}
