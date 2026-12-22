/* Squash open play, 2026-12-22 (lib/squash-open-play.ts). Run: npm test
   Pinned: the evenings read in club time across the clock change; weeks 1-3 are free and Feb 1 on
   costs $10; only well-formed evenings from the platform are offered; the flyer files are where the
   page says; the relay forwards only the named keys with the programme fixed; the page promises no
   email or text; the sitemap and the hyphenated redirect are there. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const sop = await import("./squash-open-play.ts");

const E = (id, start, end) => ({ id, start, end });
const ID1 = "4fe403d9-789b-4eca-8272-575a96275e63";
const ID2 = "11111111-2222-4333-8444-555555555555";

test("evenings read in Exton time, before and after the clock change", () => {
  assert.deepEqual(sop.eveningParts(E(ID1, "2027-01-11T23:30:00+00:00", "2027-01-12T01:30:00+00:00")), { day: "Mon, Jan 11", time: "6:30–8:30 PM" });
  assert.deepEqual(sop.eveningParts(E(ID1, "2027-03-15T22:30:00Z", "2027-03-16T00:30:00Z")), { day: "Mon, Mar 15", time: "6:30–8:30 PM" });
  // 6:30 PM on the 11th is already the 12th in UTC: the date is the club's.
  assert.equal(sop.localDate("2027-01-11T23:30:00Z"), "2027-01-11");
});

test("weeks 1-3 are free (to Fri Jan 29), then $10 a day from Mon Feb 1", () => {
  assert.deepEqual(sop.eveningPrice({ start: "2027-01-11T23:30:00Z" }), { free: true, label: "Free" });
  assert.deepEqual(sop.eveningPrice({ start: "2027-01-29T23:30:00Z" }), { free: true, label: "Free" });
  assert.deepEqual(sop.eveningPrice({ start: "2027-02-01T23:30:00Z" }), { free: false, label: "$10" });
  assert.equal(sop.SOP.feeFrom, "2027-02-01");
  assert.equal(sop.SOP.feeDollars, 10);
});

test("only well-formed evenings from the platform are offered, soonest first, once each", () => {
  const out = sop.cleanEvenings({
    evenings: [
      E(ID2, "2027-01-13T23:30:00Z", "2027-01-14T01:30:00Z"),
      E(ID1, "2027-01-11T23:30:00Z", "2027-01-12T01:30:00Z"),
      E(ID1, "2027-01-11T23:30:00Z", "2027-01-12T01:30:00Z"),
      E("not-a-uuid", "2027-01-15T23:30:00Z", "2027-01-16T01:30:00Z"),
      E("22222222-2222-4333-8444-555555555555", "soon", "later"),
      { id: "33333333-2222-4333-8444-555555555555" },
      null,
    ],
  });
  assert.deepEqual(out.map((e) => e.id), [ID1, ID2]);
  assert.deepEqual(sop.cleanEvenings(null), []);
  assert.deepEqual(sop.cleanEvenings({ evenings: "x" }), []);
  // At most MAX_EVENINGS (15), the soonest: "Pick all" must never pick more than the platform takes.
  const many = Array.from({ length: 17 }, (_, i) => E(`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    new Date(Date.UTC(2027, 1, 1 + i, 23, 30)).toISOString(), new Date(Date.UTC(2027, 1, 2 + i, 1, 30)).toISOString()));
  const capped = sop.cleanEvenings({ evenings: [...many].reverse() });
  assert.equal(sop.MAX_EVENINGS, 15);
  assert.equal(capped.length, 15);
  assert.equal(capped[0].id, many[0].id);
});

test("the flyer files are where the page says, and the preview is a small 1200x630 JPEG", () => {
  for (const f of Object.values(sop.SOP_FLYER)) assert.ok(statSync(join(ROOT, "public", f)).size > 10_000, f);
  const jpg = readFileSync(join(ROOT, "public", sop.SOP_FLYER.share));
  assert.equal(jpg[0], 0xff); assert.equal(jpg[1], 0xd8);
  assert.ok(jpg.length < 300_000, "a link preview must stay small");
  // The SOF0/SOF2 frame header carries height then width.
  let i = 2, size = null;
  while (i < jpg.length) {
    const marker = jpg[i + 1], len = jpg.readUInt16BE(i + 2);
    if (marker === 0xc0 || marker === 0xc2) { size = [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; break; }
    i += 2 + len;
  }
  assert.deepEqual(size, [1200, 630]);
  assert.equal(readFileSync(join(ROOT, "public", sop.SOP_FLYER.pdf)).toString("latin1", 0, 5), "%PDF-");
});

test("the relay forwards only the named keys, with the programme fixed server-side", () => {
  const src = read("app/api/squash-open-play/route.ts");
  assert.match(src, /programme: SQUASH_OPEN_PLAY_PROGRAMME,/);
  assert.match(src, /\/api\/public\/open-play/);
  assert.doesNotMatch(src, /\.\.\.b\b|JSON\.stringify\(b\)/, "never forward the visitor's body as sent");
  assert.equal(sop.SQUASH_OPEN_PLAY_PROGRAMME, "squash-open-play");
});

test("the page promises no email or text, and asks for an email and/or a phone", () => {
  const form = read("app/squashopenplay/RegisterForm.tsx");
  assert.match(form, /We don&rsquo;t send a confirmation email or text/);
  assert.match(form, /Give an email, a phone number, or both\./);
  assert.doesNotMatch(form, /text message consent|agree to receive texts/i);
  // Never "You're registered" unless an evening was; never tells a stranger someone was already on the list.
  assert.match(form, /results\.some\(\(r\) => r\.outcome === "registered"\)/);
  assert.doesNotMatch(form, /already registered/i);
  // "Free" is readable in the light theme (the default): a token darkened there.
  assert.match(read("app/globals.css"), /--green-ink: #1E7A32;/);
  assert.doesNotMatch(form + read("app/squashopenplay/page.tsx"), /--color-green-hi/);
  const page = read("app/squashopenplay/page.tsx");
  assert.match(page, /Registration is required\./);
});

test("the sitemap lists the page, and /squash-open-play lands on it", () => {
  assert.equal(sop.SQUASH_OPEN_PLAY_PATH, "/squashopenplay");
  assert.match(read("app/sitemap.ts"), /SQUASH_OPEN_PLAY_PATH/);
  assert.match(read("next.config.ts"), /source: '\/squash-open-play', destination: '\/squashopenplay'/);
});
