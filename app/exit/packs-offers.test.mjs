/* What the vestibule's packs panel must never get wrong about its dated lines, 2026-12-17
   (packs-offers.ts, PacksHero.tsx).
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test, on the .ts sources; Node strips the types itself)

   Why committed: a wall that quotes a code on a day it does not work, or two codes at once,
   type-checks. So does a boundary written in UTC that is an hour off Exton's midnight. */
import { test } from "node:test";
import assert from "node:assert/strict";

const O = await import("./packs-offers.ts");
const { couponAt, giftLineAt, PACK_COUPONS, GIFT_LINE } = O;

/** A wall-clock time at the club (Exton is UTC-5 all through these dates). */
const et = (y, mo, d, h = 0, mi = 0, s = 0) => Date.UTC(y, mo - 1, d, h + 5, mi, s);

/** The instant as Exton reads it, "YYYY-MM-DD HH:MM:SS". */
const club = (ms) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(ms).replace(",", "");

const code = (now) => couponAt(now)?.code ?? null;

test("every boundary is a midnight at the club, not in UTC", () => {
  for (const c of PACK_COUPONS) {
    assert.equal(club(Date.parse(c.from)).slice(11), "00:00:00", `${c.code} from`);
    assert.equal(club(Date.parse(c.until)).slice(11), "00:00:00", `${c.code} until`);
  }
  assert.equal(club(Date.parse(GIFT_LINE.from)), "2026-12-18 00:00:00");
  assert.equal(club(Date.parse(GIFT_LINE.until)), "2027-01-11 00:00:00");
});

test("the dates are the ones Aniket set: HOLIDAY5 alone, from the 18th through Sun Jan 10 (no New Year code)", () => {
  assert.equal(PACK_COUPONS.length, 1);
  const [h] = PACK_COUPONS;
  assert.equal(h.code, "HOLIDAY5");
  assert.equal(h.percentOff, 5);
  assert.equal(club(Date.parse(h.from)), "2026-12-18 00:00:00");
  assert.equal(club(Date.parse(h.until) - 1000), "2027-01-10 23:59:59");
  // The gift line runs the same days.
  assert.equal(GIFT_LINE.from, h.from);
  assert.equal(GIFT_LINE.until, h.until);
});

test("the last day each band names is the last day it is up", () => {
  const day = (ms) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric" })
      .format(ms); // "Sun, Jan 3"
  for (const c of PACK_COUPONS) assert.equal(c.untilWords, day(Date.parse(c.until) - 1), c.code);
});

test("nothing before the 18th, and nothing on the server render", () => {
  assert.equal(code(0), null);
  assert.equal(giftLineAt(0), false);
  assert.equal(code(et(2026, 12, 17, 23, 59, 59)), null);
  assert.equal(giftLineAt(et(2026, 12, 17, 23, 59, 59)), false);
  /* The DIWALI2026 days are long over and are not in the list. */
  assert.equal(code(et(2026, 11, 5, 12)), null);
});

test("HOLIDAY5 and the gift line from midnight on the 18th through the end of Sun Jan 10", () => {
  for (const t of [et(2026, 12, 18), et(2026, 12, 25, 9), et(2027, 1, 1, 12), et(2027, 1, 4), et(2027, 1, 10, 23, 59, 59)]) {
    assert.equal(code(t), "HOLIDAY5", club(t));
    assert.equal(giftLineAt(t), true, club(t));
  }
});

test("everything is down from midnight on Mon Jan 11", () => {
  assert.equal(code(et(2027, 1, 11)), null);
  assert.equal(giftLineAt(et(2027, 1, 11)), false);
  assert.equal(code(et(2027, 1, 14, 12)), null);
  assert.equal(code(et(2027, 6, 1)), null);
});

test("one code at a time: the windows never overlap and leave no gap between them", () => {
  for (let i = 1; i < PACK_COUPONS.length; i++) {
    assert.equal(PACK_COUPONS[i].from, PACK_COUPONS[i - 1].until);
  }
});

test("the gift line's address is the buy page, as the wall prints it", () => {
  assert.equal(GIFT_LINE.words, "extonsports.com/court-packs");
  assert.equal(GIFT_LINE.words.split("/").length, 2);
});
