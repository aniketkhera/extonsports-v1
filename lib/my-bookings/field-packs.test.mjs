/* Field packs on extonsports.com, 2026-12-21.
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   Aniket, 21 Dec 2026: "set up the field packs and then put those on the website too for
   bookings." A field pack is hours of the WHOLE field — all three cricket lanes at once, the
   app's court_halls row 'field' — sold as a Field 5-pack $635, 10-pack $1,150 and 20-pack $2,080
   (60 / 120 / 240 days from the first booked session, startable for 12 months). One credit is
   one hour of the whole field. orangish-app docs/court-packs.md, "Field packs (2026-12-21)":
     D1  field credits pay only for the whole field, lane packs only for lanes;
     D3  on every answer a field offer, pack or slot is sportId = the hall's court_halls.id (a
         uuid), sport "Field", with hallKey "field" (and unit "field" on the slot) beside it —
         the site must not REQUIRE hallKey;
     D6  a field booking with a pack needs the setup tick (agreeSetup), whole hours, credits = hours;
     D11 a field pack is "N hours of the whole field (all three cricket lanes)", never a court or
         a lane; the booking reads "Field (all three lanes)".

   Same harness as ./ball-machine.test.mjs: .tsx through the repo's TypeScript, next/* stubbed,
   global fetch stubbed, so no call leaves this machine.

   Everything here passes `tsc` when broken: read a field slot by the lane rule (credits = courts
   × hours) and every field quote is "couldn't reach the booking system"; send a field booking
   without agreeSetup and the platform refuses it every time; link a field pack to the app's form
   by its uuid and the form opens on the wrong sport; word it as "1 field" or "3 cricket lanes"
   and the guest is told something false; key the hall without a shape check and a planted value
   rides into a link. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/* ── the harness (as ./ball-machine.test.mjs) ── */

const stub = (src) => "data:text/javascript," + encodeURIComponent(src);
const STUBS = {
  "next/headers": stub(`
    export async function cookies() {
      const jar = globalThis.__test?.cookies ?? {};
      return { get: (n) => (Object.hasOwn(jar, n) ? { name: n, value: jar[n] } : undefined) };
    }
    export async function headers() { return new Headers(globalThis.__test?.headers ?? {}); }`),
  "next/navigation": stub(`
    export function usePathname() { return globalThis.__test?.pathname ?? "/"; }
    export function useRouter() { return { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }; }`),
  "next/link": stub(`import m from ${JSON.stringify(pathToFileURL(join(ROOT, "node_modules/next/link.js")).href)};
    export default m.default ?? m;`),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (STUBS[specifier]) return { url: STUBS[specifier], shortCircuit: true };
    const spec = specifier.startsWith("@/") ? pathToFileURL(join(ROOT, specifier.slice(2))).href : specifier;
    try {
      return nextResolve(spec, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(spec)) throw err;
      if (!/^(\.{1,2}\/|file:)/.test(spec)) return nextResolve(spec + ".js", context);
      for (const ext of [".ts", ".tsx"]) {
        try {
          return nextResolve(spec + ext, context);
        } catch {
          /* next extension */
        }
      }
      throw err;
    }
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) {
      return { format: "module", source: "export default new Proxy({}, { get: (_, k) => String(k) });", shortCircuit: true };
    }
    if (!url.startsWith("file:") || !url.endsWith(".tsx")) return nextLoad(url, context);
    const file = fileURLToPath(url);
    const out = ts.transpileModule(readFileSync(file, "utf8"), {
      fileName: file,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: out.outputText, shortCircuit: true };
  },
});

// platform.ts reads its base URL once, at load; the relay secret on every call.
process.env.ORANGISH_API_BASE = "https://platform.test";
delete process.env.EXTON_RELAY_SECRET;

const { createElement: h } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const S = await import("./session.ts");
const G = await import("./guard.ts");
const V = await import("./view.ts");
const C = await import("./copy.ts");
const P = await import("./platform.ts");
const B = await import("../booking.ts");
const L = await import("./pack-links.ts");
const K = await import("./coupon.ts");

/** The visible text of rendered markup, entities decoded, whitespace collapsed. */
function textOf(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?(?:a|span|b|strong|em)\b[^>]*>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const read = (p) => readFileSync(join(ROOT, p), "utf8");
/** Code with comments removed. Keeps "https://". */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const radios = (html, name) =>
  [...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => tag.includes(`name="${name}"`))
    .map((tag) => ({ value: tag.match(/value="([^"]*)"/)?.[1], checked: /\schecked(=""|\s|\/|>)/.test(tag) }));

/** YYYY-MM-DD `days` from today (UTC), so a rendered page is never past the card window or
 *  inside the 24-hour cutoff whatever day the suite runs. */
function daysAhead(days) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/* ── fixtures ──────────────────────────────────────────────────────────── */

const OWN = "https://www.extonsports.com";
const APP_FORM = "https://app.orangish.io/book-court/exton-sports";
// The real field's court_halls.id at Exton (the spec), and a cricket sport id.
const FIELD = "c094b3ad-7657-4c4f-83a7-6b59c9050665";
const CRICKET = "4b0c1d1b-3333-4c2b-9e1f-0a1b2c3d4e5f";
const BADMINTON = "bfff160c-1111-4c2b-9e1f-0a1b2c3d4e5f";
const SQUASH = "3dda7884-2222-4c2b-9e1f-0a1b2c3d4e5f";
const SERIES = "3f2b6c1e-8a4d-4c2b-9e1f-0a1b2c3d4e5f";
const TOKEN = "A".repeat(20) + "_-" + "b".repeat(21);
const KEY = "Ab3_-cdEfGhIjKlMnOpQrS";
const SECRET = "s".repeat(40);

/** A Field offer as the platform's offers endpoint sends it (D3): the hall's id, "Field", the
 *  hall's card prices ($130 / $150), and hallKey. */
const fieldOffer = (credits, priceCents, windowDays, over = {}) => ({
  sportId: FIELD, sport: "Field", hallKey: "field", unit: "field", name: `Field ${credits}-pack`, credits, priceCents,
  perHourCents: priceCents / credits, cardStandardCents: 13000, cardPeakCents: 15000, windowDays, unusedMonths: 12, ...over,
});
const laneOffer = (sportId, sport, credits, priceCents, windowDays, card) => ({
  sportId, sport, name: `${sport} ${credits}-pack`, credits, priceCents, perHourCents: priceCents / credits,
  cardStandardCents: card[0], cardPeakCents: card[1], windowDays, unusedMonths: 12,
});
const FIELD_OFFERS = [fieldOffer(5, 63500, 60), fieldOffer(10, 115000, 120), fieldOffer(20, 208000, 240)];
const OFFERS_JSON = {
  offers: [
    laneOffer(BADMINTON, "Badminton", 5, 20000, 60, [4000, 4500]),
    laneOffer(BADMINTON, "Badminton", 10, 35000, 120, [4000, 4500]),
    laneOffer(CRICKET, "Cricket", 5, 27500, 60, [5500, 6500]),
    laneOffer(CRICKET, "Cricket", 10, 50000, 120, [5500, 6500]),
    laneOffer(SQUASH, "Squash", 5, 20000, 60, [3000, 3500]),
    ...FIELD_OFFERS,
  ],
  terms: { version: "2026-12-21-1", title: "Exton Sports — court pack terms", sections: [{ heading: "Field packs", body: "Field packs are for the whole field." }] },
};

const SEL_FIELD = { sportId: FIELD, date: daysAhead(7), startTime: "18:00", hours: 2, courts: 3, preferCourtId: null };
const FIELD_SLOT = {
  sport: "Field", sportId: FIELD, unit: "field", hallKey: "field", courts: 3, hours: 2,
  whenText: "Mon, Dec 28 · 6:00–8:00 PM", credits: 2, cardTotalCents: 30000, creditValueCents: 12700, savesCents: 4600,
};
const TERMS = { version: "2026-10-13-3", url: "/book-court/exton-sports/terms" };
const FIELD_PACK = {
  ref: "PK-FLD001", sport: "Field", sportId: FIELD, hallKey: "field", name: "Field 5-pack",
  creditsTotal: 5, creditsLeft: 5, creditsBooked: 0, status: "active",
  validUntil: null, validUntilText: null, clock: "not_started",
  clockText: "Your 60 days start when you first play", unusedUntilText: "Dec 21, 2027", uses: [],
};
const CHOICE = {
  packName: "Field 5-pack", creditsLeftAfter: 3, creditsTotal: 5, validUntilText: null, clock: "provisional",
  clockText: "Your 60 days start at your first game — Dec 28 if you play as booked",
};
const quote = (over = {}) => ({
  slot: FIELD_SLOT, terms: TERMS, session: "match", email: "a•••@example.com", packs: [FIELD_PACK], choice: CHOICE, refusal: null,
  ...over,
});
const BOOKED = {
  status: "booked",
  booking: { seriesId: SERIES, whenText: "Mon, Dec 28 · 6:00–8:00 PM", courts: ["CRICKET 1", "CRICKET 2", "CRICKET 3"], credits: 2, lightsNote: null },
  pack: { name: "Field 5-pack", creditsLeft: 3, creditsTotal: 5, validUntilText: null, clockText: "Your 60 days start at your first game — Dec 28 if you play as booked", clock: "provisional" },
};

function stubFetch(responder) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const r = await responder(String(url), init);
    return new Response(JSON.stringify(r.body ?? null), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  };
  return calls;
}

beforeEach(() => {
  globalThis.__test = { cookies: {}, headers: {} };
  delete process.env.EXTON_RELAY_SECRET;
  G.resetLimits();
});

/* ── 1. the links to the app's form: hall:field, never the uuid (lib/booking.ts) ─────── */

test("booking.ts: a field pack's links open the form on its hall choice, sport_id=hall:field — no courts, no court", () => {
  assert.equal(B.hallChoiceId("field"), "hall:field");
  for (const bad of ["Field", "f", "field!", "../x", "hall:field", "", null, undefined, 7]) assert.equal(B.hallChoiceId(bad), null, String(bad));

  assert.equal(B.bookWithPackUrl(FIELD, null, "field"), `${APP_FORM}?pay=pack&sport_id=hall%3Afield`);
  const withSlot = new URL(B.bookWithPackUrl(FIELD, { ...SEL_FIELD, preferCourtId: CRICKET }, "field"));
  assert.equal(withSlot.searchParams.get("pay"), "pack");
  assert.equal(withSlot.searchParams.get("sport_id"), "hall:field");
  assert.equal(withSlot.searchParams.get("date"), SEL_FIELD.date);
  assert.equal(withSlot.searchParams.get("start_time"), "18:00");
  assert.equal(withSlot.searchParams.get("hours"), "2");
  assert.equal(withSlot.searchParams.has("courts"), false);
  assert.equal(withSlot.searchParams.has("court_id"), false);

  const card = new URL(B.bookByCardUrl(SEL_FIELD, "field"));
  assert.equal(card.searchParams.has("pay"), false);
  assert.equal(card.searchParams.get("sport_id"), "hall:field");
  assert.equal(card.searchParams.has("courts"), false);

  // No hall (or a key that is not one): exactly the links of before.
  assert.equal(B.bookWithPackUrl(CRICKET, null, null), B.bookWithPackUrl(CRICKET));
  assert.equal(B.bookWithPackUrl(CRICKET, null, "Bad Key"), `${APP_FORM}?pay=pack&sport_id=${CRICKET}`);
  const lane = { sportId: CRICKET, date: "2026-12-28", startTime: "18:00", hours: 1, courts: 2, preferCourtId: null };
  assert.equal(B.bookByCardUrl(lane, null), B.bookByCardUrl(lane));
  assert.match(B.bookByCardUrl(lane), /courts=2/);
});

test("booking.ts: the Field packs links have their own switch, ON since 2026-12-21, and go by the /court-packs/field short link", () => {
  assert.equal(B.FIELD_PACKS_LIVE, true);
  assert.equal(B.FIELD_PACKS_PATH, "/court-packs/field");
  // Not PACKS_LIVE, which stays off as the holiday notice left it.
  assert.equal(B.PACKS_LIVE, false);
});

/* ── 2. the offers, the coupon and the short links ─────────────────────────────────── */

test("toOffers: the three Field offers are their own sport — the hall's id, hallKey 'field', 20 credits allowed", () => {
  const v = V.toOffers(OFFERS_JSON);
  assert.ok(v);
  const field = v.offers.filter((o) => o.sportId === FIELD);
  assert.deepEqual(field.map((o) => [o.name, o.credits, o.priceCents, o.perHourCents, o.windowDays, o.unusedMonths, o.hallKey]), [
    ["Field 5-pack", 5, 63500, 12700, 60, 12, "field"],
    ["Field 10-pack", 10, 115000, 11500, 120, 12, "field"],
    ["Field 20-pack", 20, 208000, 10400, 240, 12, "field"],
  ]);
  assert.deepEqual(field.map((o) => [o.cardStandardCents, o.cardPeakCents]), [[13000, 15000], [13000, 15000], [13000, 15000]]);
  // The cricket lane packs are untouched — not hidden as "repeats", and no hallKey key at all.
  const cricket = v.offers.filter((o) => o.sportId === CRICKET);
  assert.equal(cricket.length, 2);
  for (const o of cricket) assert.equal("hallKey" in o, false);
  assert.equal(v.offers.length, 8);
});

test("toOffers: the site does not REQUIRE hallKey (D3) — unit 'field' or the sport 'Field' says it too; a malformed key drops the offer", () => {
  const one = (o) => V.toOffers({ ...OFFERS_JSON, offers: [o] })?.offers ?? [];
  const bare = fieldOffer(5, 63500, 60);
  delete bare.hallKey;
  delete bare.unit;
  assert.equal(one(bare)[0].hallKey, "field", "by the sport's name");
  assert.equal(one({ ...bare, sport: "Whole Field", unit: "field" })[0].hallKey, "field", "by unit");
  assert.equal(one({ ...bare, sport: "Whole Field" })[0].hallKey ?? null, null, "neither: not a hall");
  for (const hallKey of ["Field", "", "x", "field;drop", 7, true]) assert.deepEqual(one({ ...bare, hallKey }), [], JSON.stringify(hallKey));
  assert.equal(one({ ...bare, hallKey: null })[0].hallKey, "field");
});

test("coupon: HOLIDAY5 prices the Field packs $600 / $1,090 / $1,975 — the same allow-list, keyed by the field's own id", () => {
  const prices = [
    { sportId: CRICKET, credits: 5, listPriceCents: 27500, priceCents: 26000 },
    { sportId: FIELD, credits: 5, listPriceCents: 63500, priceCents: 60000, hallKey: "field" },
    { sportId: FIELD, credits: 10, listPriceCents: 115000, priceCents: 109000, hallKey: "field" },
    { sportId: FIELD, credits: 20, listPriceCents: 208000, priceCents: 197500, hallKey: "field" },
  ];
  const q = V.toCouponQuote({ code: "HOLIDAY5", percentOff: 5, validUntil: "2027-01-04T05:00:00Z", roundDownCents: 500, prices }, "HOLIDAY5");
  assert.ok(q, "a cricket 5-pack and a Field 5-pack are two offers, not a repeat");
  const offers = V.toOffers(OFFERS_JSON).offers;
  const f20 = offers.find((o) => o.sportId === FIELD && o.credits === 20);
  assert.deepEqual(K.couponPriceFor(f20, q), { listPriceCents: 208000, priceCents: 197500, perHourCents: 9875, savesCents: 10500 });
  const c5 = offers.find((o) => o.sportId === CRICKET && o.credits === 5);
  assert.equal(K.couponPriceFor(c5, q).priceCents, 26000, "the cricket lane 5-pack keeps its own price");
  assert.equal(C.sizeTile(K.pricedOffer(f20, q).offer)[2], "$98.75 an hour");
});

test("pack-links: /court-packs/field picks the Field tile by its name; a size it sells rides along", () => {
  const offers = V.toOffers(OFFERS_JSON).offers;
  assert.equal(L.packSportForSlug("field", offers), FIELD);
  assert.equal(L.packLinkTarget("field", offers, 20), `/court-packs?sport=${FIELD}&credits=20`);
  assert.equal(L.packLinkTarget("cricket", offers, 20), `/court-packs?sport=${CRICKET}`, "no cricket 20-pack");
  // No field pack on sale yet: the short link still lands, on the plain page.
  assert.equal(L.packLinkTarget("field", offers.filter((o) => o.sportId !== FIELD)), "/court-packs");
});

/* ── 3. the pack cards, purchase, gift card, My bookings rows ──────────────────────── */

test("toPack: a field pack keeps hallKey and its card's link opens the form on the field; a lane pack is the object it was", () => {
  const p = V.toPack(FIELD_PACK);
  assert.equal(p.hallKey, "field");
  assert.equal(p.bookUrl, `${APP_FORM}?pay=pack&sport_id=hall%3Afield`);
  assert.equal(V.toPack({ ...FIELD_PACK, creditsTotal: 20, creditsLeft: 20, name: "Field 20-pack" }).creditsTotal, 20);
  assert.equal(V.toPack({ ...FIELD_PACK, hallKey: "Bad!" }), null);
  const lane = V.toPack({ ...FIELD_PACK, sport: "Cricket", sportId: CRICKET, hallKey: undefined, name: "Cricket 5-pack" });
  assert.equal("hallKey" in lane, false);
  assert.equal(lane.bookUrl, `${APP_FORM}?pay=pack&sport_id=${CRICKET}`);
});

test("toPurchase / toGiftCard / toView rows: the hall key is read leniently — display only; a bad one is ignored, never fatal", () => {
  const base = { state: "active", sport: "Field", sportId: FIELD, credits: 20, priceCents: 208000, maskedEmail: "a•••@example.com", name: "Field 20-pack", windowDays: 240 };
  assert.equal(V.toPurchase({ ...base, hallKey: "field" }).hallKey, "field");
  assert.equal(V.toPurchase({ ...base, hallKey: "BAD!" }).hallKey, "field", "the bad key is ignored; the sport still names the field");
  assert.equal("hallKey" in V.toPurchase({ ...base, sport: "Cricket", sportId: CRICKET }), false);

  const card = { recipientName: "Maya", fromName: "Priya", sport: "Field", credits: 5, hallKey: "field" };
  assert.equal(V.toGiftCard(card).hallKey, "field");
  assert.equal("hallKey" in V.toGiftCard({ ...card, sport: "Cricket", hallKey: undefined }), false);

  const row = {
    seriesId: SERIES, sport: "Field", whenText: "Mon, Dec 28 · 6:00–8:00 PM", startsAt: "2026-12-28T23:00:00Z",
    cancelBy: "2026-12-27T23:00:00Z", cancelByText: "Sun, Dec 27, 6:00 PM", courts: ["CRICKET 1", "CRICKET 2", "CRICKET 3"],
    amountPaidCents: 0, status: "active", cancellable: true, blockedReason: null,
    paidWith: "pack", credits: 2, packName: "Field 5-pack", packRef: "PK-FLD001", hallKey: "field",
  };
  const view = V.toView({ club: { name: "Exton Sports Center", phone: "(484) 252-2523" }, email: null, cutoffHours: 24, bookings: [row, { ...row, hallKey: "%%", sport: "Cricket" }] });
  assert.equal(view.bookings.length, 2, "a bad hall key never drops a booking");
  assert.equal(view.bookings[0].hallKey, "field");
  assert.equal("hallKey" in view.bookings[1], false);
  assert.equal(C.bookingWhere(view.bookings[0]), "Field (all three lanes)");
  assert.equal(C.bookingWhere(view.bookings[1]), "Courts: CRICKET 1, CRICKET 2, CRICKET 3");
});

/* ── 4. the slot: credits = hours, the setup, the card link ────────────────────────── */

test("toQuote: a field slot is credits = hours, unit 'field', the hall key kept — and its card link opens the form on the field", () => {
  const v = V.toQuote(quote(), SEL_FIELD);
  assert.ok(v);
  assert.deepEqual(v.slot, FIELD_SLOT);
  const card = new URL(v.cardUrl);
  assert.equal(card.searchParams.get("sport_id"), "hall:field");
  assert.equal(card.searchParams.get("hours"), "2");
  assert.equal(card.searchParams.has("courts"), false);
  // Without hallKey on the wire (D3: never required), unit 'field' alone names it.
  const bare = { ...FIELD_SLOT };
  delete bare.hallKey;
  assert.equal(V.toQuote(quote({ slot: bare }), SEL_FIELD).slot.hallKey, "field");
  // A 20-pack's three hours on the field: 3 credits.
  assert.equal(V.toQuote(quote({ slot: { ...FIELD_SLOT, hours: 3, credits: 3 } }), { ...SEL_FIELD, hours: 3 }).slot.credits, 3);
});

test("toQuote: ⛔ a field slot priced by the lane rule, worded as lanes, for another hall or another id is refused", () => {
  const bad = [
    { ...FIELD_SLOT, credits: 6 }, // courts × hours: a field-hour is one credit, not three
    { ...FIELD_SLOT, unit: "lane" }, // a hall worded as lanes
    { ...FIELD_SLOT, hallKey: "throwball" }, // a hall this site has no setup words for
    { ...FIELD_SLOT, hallKey: "FIELD" },
    { ...FIELD_SLOT, sportId: CRICKET },
    { ...FIELD_SLOT, hallKey: undefined, unit: "pitch" },
  ];
  for (const slot of bad) assert.equal(V.toQuote(quote({ slot }), SEL_FIELD), null, JSON.stringify(slot));
  // And a lane slot stays a lane slot: the old rule, no hallKey key.
  const LANE = { sport: "Cricket", sportId: CRICKET, unit: "lane", courts: 2, hours: 1, whenText: "x", credits: 2, cardTotalCents: 11000, creditValueCents: 5500, savesCents: 0 };
  const laneSel = { ...SEL_FIELD, sportId: CRICKET, hours: 1, courts: 2 };
  const v = V.toQuote(quote({ slot: LANE, packs: [], choice: { ...CHOICE, packName: "Cricket 5-pack" } }), laneSel);
  assert.deepEqual(v.slot, LANE);
  assert.equal(V.toQuote(quote({ slot: { ...LANE, credits: 1 } }), laneSel), null);
  assert.equal(V.toQuote(quote({ slot: { ...LANE, unit: "field", sport: "Cricket", hallKey: null } }), laneSel), null);
});

test("every hall view.ts lets through has its setup words in copy.ts — no field booking ever reaches Book without them", () => {
  assert.deepEqual([...V.PACK_HALLS], ["field"]);
  for (const k of V.PACK_HALLS) assert.ok(C.hallSetup(k), k);
  assert.equal(C.hallSetup(null), null);
  assert.equal(C.hallSetup("throwball"), null);
  assert.equal(C.hallSetup("toString"), null);
  // WORD FOR WORD the app's card form box (orangish-app lib/court-hall-rules.ts HALL_COPY.field,
  // read on 2026-12-21; that repo is not here to read, so the words are pinned — a change there
  // changes copy.ts and this together).
  assert.deepEqual(C.hallSetup("field"), {
    title: "Setting up the field",
    steps: [
      "Pull the nets between the three lanes back to the wall.",
      "Wheel the bowling machines to the side.",
      "Before your time ends, draw the lane nets back across and wheel the bowling machines back.",
    ],
    tick: "We'll put the lane nets and bowling machines back before our time ends.",
  });
});

test("parsePackSelection: the field's hand-off is the hall's id like any sport's; n is 3 (its lanes) or 0 (the app's hall count)", () => {
  const qs = (n) => new URLSearchParams(`s=${FIELD}&d=${SEL_FIELD.date}&t=18:00&h=2&n=${n}`);
  assert.deepEqual(S.parsePackSelection(qs(3)), SEL_FIELD);
  assert.equal(S.parsePackSelection(qs(0)).courts, 0);
  // Both park and come back exactly.
  for (const n of [0, 3]) {
    const sel = S.parsePackSelection(qs(n));
    assert.deepEqual(S.decodePackSel(S.packSelCookie(sel).value), sel);
  }
  // hall:field is the APP FORM's id, never a hand-off's: still refused.
  assert.equal(S.parsePackSelection(new URLSearchParams(`s=hall:field&d=${SEL_FIELD.date}&t=18:00&h=2&n=3`)), null);
});

/* ── 5. Book: agreeSetup, setup_required ───────────────────────────────────────────── */

test("toBooked / fromSiteBook: the platform's 400 setup_required is its own answer — refused at the door, nothing booked", () => {
  assert.deepEqual(V.toBooked(400, { status: "setup_required", message: "Please tick the box" }), { status: "setup_required" });
  assert.deepEqual(V.fromSiteBook(200, { status: "setup_required" }), { status: "setup_required" });
  assert.equal(V.isBookSuccess({ status: "setup_required" }), false);
  assert.equal(C.bookMessage({ status: "setup_required" }), "Tick the setup box first: you put the lane nets and bowling machines back before your time ends.");
  // A field booking that landed reads like any other: three rows, one series.
  const v = V.toBooked(200, BOOKED);
  assert.equal(v.status, "booked");
  assert.deepEqual(v.booking.courts, ["CRICKET 1", "CRICKET 2", "CRICKET 3"]);
});

test("packBook: agreeSetup: true goes top-level only when ticked — otherwise the body is the one it always was", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  const calls = stubFetch(() => ({ body: BOOKED }));
  const input = { sel: SEL_FIELD, requestKey: KEY, agreeTerms: true, termsVersion: "2026-10-13-3", expectCredits: 2 };
  await P.packBook({ ...input, agreeSetup: true }, TOKEN, "203.0.113.9");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.agreeSetup, true);
  assert.deepEqual(sent.sel, SEL_FIELD);
  assert.equal("agreeSetup" in sent.sel, false);
  for (const extra of [{}, { agreeSetup: false }]) {
    await P.packBook({ ...input, ...extra }, TOKEN, "203.0.113.9");
    const body = JSON.parse(calls.at(-1).init.body);
    assert.deepEqual(Object.keys(body).sort(), ["agreeTerms", "club", "expectCredits", "requestKey", "scope", "sel", "termsVersion"]);
  }
});

const book = await import("../../app/api/my-bookings/pack/book/route.ts");
function bookReq(body) {
  return new Request(`${OWN}/api/my-bookings/pack/book`, {
    method: "POST",
    headers: { origin: OWN, "content-type": "application/json", "sec-fetch-site": "same-origin", "x-real-ip": "203.0.113.7" },
    body: JSON.stringify(body),
  });
}
function park(sel) {
  process.env.EXTON_RELAY_SECRET = SECRET;
  globalThis.__test = { cookies: { [S.DEVICE_COOKIE]: TOKEN, [S.PACK_SEL_COOKIE]: S.packSelCookie(sel).value }, headers: {} };
}
const BODY = { sel: SEL_FIELD, requestKey: KEY, agreeTerms: true, termsVersion: "2026-10-13-3", expectCredits: 2, agreeSetup: true };

test("book route: the page's agreeSetup: true is passed on; absent is not sent; the platform's setup_required comes back", async () => {
  park(SEL_FIELD);
  let calls = stubFetch(() => ({ body: BOOKED }));
  assert.equal((await (await book.POST(bookReq(BODY))).json()).status, "booked");
  assert.equal(JSON.parse(calls[0].init.body).agreeSetup, true);

  G.resetLimits();
  park(SEL_FIELD);
  calls = stubFetch(() => ({ status: 400, body: { status: "setup_required", message: "Please tick the box" } }));
  const noTick = { ...BODY };
  delete noTick.agreeSetup;
  const res = await book.POST(bookReq(noTick));
  assert.equal((await res.json()).status, "setup_required");
  assert.equal("agreeSetup" in JSON.parse(calls[0].init.body), false);
  // Refused before anything was written: the parked slot stays, so the guest ticks and presses again.
  assert.equal(res.headers.getSetCookie().some((c) => c.startsWith(`${S.PACK_SEL_COOKIE}=`)), false);
});

test("book route: an agreeSetup that is not a boolean is 400 (=> try again), nothing sent", async () => {
  for (const agreeSetup of ["true", 1, null, {}]) {
    G.resetLimits();
    park(SEL_FIELD);
    const calls = stubFetch(() => ({ body: BOOKED }));
    const res = await book.POST(bookReq({ ...BODY, agreeSetup }));
    assert.equal(res.status, 400, JSON.stringify(agreeSetup));
    assert.equal(calls.length, 0);
  }
});

/* ── 6. the words (D11) ────────────────────────────────────────────────────────────── */

test("copy: a field is never a court or a lane — units, the slot, the buttons, the cancel sheet", () => {
  assert.equal(C.unitForSport("Field"), "field");
  assert.equal(C.unitForSport("Cricket"), "lane");
  assert.equal(C.unitForSport("Badminton"), "court");
  assert.equal(C.packUnit({ sport: "Cricket", hallKey: "field" }), "field");
  assert.equal(C.packUnit({ sport: "Cricket" }), "lane");

  const slot = V.toQuote(quote(), SEL_FIELD).slot;
  assert.equal(
    C.slotSummary(slot, { date: "2026-12-28", startTime: "18:00", hours: 2 }),
    "The whole field (all three lanes), 6:00 PM–8:00 PM, Mon, Dec 28 · 2 credits · By card $300.00",
  );
  assert.equal(C.savesLine(slot), "This booking is $300.00 by card — your pack saves you $46.00.");
  assert.equal(C.bookWithMyPack("Field", "field"), "Book the field with my pack");
  assert.equal(C.bookWithMyPack("Field"), "Book the field with my pack");
  assert.equal(C.bookWithMyPack("Cricket"), "Book a lane with my pack");
  assert.equal(C.buySportPack("Field"), "Buy a field pack");
  assert.equal(C.buySportPack("Cricket", "field"), "Buy a field pack");
  assert.equal(C.buySportPack("Cricket"), "Buy a cricket court pack");
  assert.equal(C.packConfirmText(2, null, 3, "field"), "Cancel this booking? You get back 2 credits. The whole field goes back on sale straight away.");
  assert.equal(C.packConfirmText(2, null, 2, "lane"), "Cancel this booking? You get back 2 credits. The lanes go back on sale straight away.");
});

test("copy: refusals on the field — fewer HOURS, never fewer fields; lane and field packs never pay for each other", () => {
  const ctx = { sport: "Field", unit: "field", need: 3, email: "a•••@example.com", phone: "(484) 252-2523", date: "2026-12-28", today: "2026-12-21", card: true };
  const r = (over) => ({ need: null, sports: [], maxCredits: null, creditsLeft: null, creditsTotal: null, lo: null, hi: null, maxDays: null, ...over });
  assert.equal(
    C.refusalText(r({ reason: "wrong_sport", sports: ["Cricket"] }), ctx),
    "Your pack is for cricket, and this is the whole field (all three lanes). Lane and court packs can't book the whole field.",
  );
  assert.equal(
    C.refusalText(r({ reason: "wrong_sport", sports: ["Field"] }), { ...ctx, sport: "Cricket", unit: "lane" }),
    "Your pack is for the whole field, and this is a cricket lane. A field pack books only the whole field.",
  );
  // Neither side a field: the sentence of before, word for word.
  assert.equal(
    C.refusalText(r({ reason: "wrong_sport", sports: ["Badminton"] }), { ...ctx, sport: "Cricket", unit: "lane" }),
    "Your court pack is for badminton, and this is a cricket lane. A pack covers one sport.",
  );
  assert.equal(
    C.refusalText(r({ reason: "too_many_credits", maxCredits: 2 }), ctx),
    "This booking needs 3 credits and your largest field pack holds 2 credits. Book fewer hours, or pay by card.",
  );
  assert.equal(
    C.refusalText(r({ reason: "not_enough_credits", creditsLeft: 1 }), ctx),
    "This booking needs 3 credits and your field pack has 1 left. Book the field for 1 hour, or pay by card.",
  );
  assert.equal(
    C.refusalText(r({ reason: "not_enough_credits", creditsLeft: 2 }), { ...ctx, card: false }),
    "This booking needs 3 credits and your field pack has 2 left. Book fewer hours.",
  );
  assert.equal(C.refusalText(r({ reason: "expired", hi: "2027-02-01" }), ctx), "Your field pack expired on Feb 1.");
  assert.equal(C.refusalText(r({ reason: "expired" }), ctx), "Your field pack has expired.");
  assert.doesNotMatch(
    ["wrong_sport", "too_many_credits", "not_enough_credits", "expired", "used_up", "all_booked", "outside_window"]
      .map((reason) => C.refusalText(r({ reason, creditsLeft: 2, maxCredits: 2, sports: ["Cricket"] }), ctx)).join(" "),
    /fields|\bcourt pack\b|\b\d+ field\b/,
  );
});

test("copy: the buy page's words for a Field offer — hours of the whole field, per field-hour, the setup, the two kinds", () => {
  const offers = V.toOffers(OFFERS_JSON).offers;
  const f5 = offers.find((o) => o.sportId === FIELD && o.credits === 5);
  assert.deepEqual(C.whatYouGet(f5), [
    "5 hours of the whole field (all three cricket lanes). 1 credit books the whole field for one hour.",
    "Any hour we're open — peak included.",
    "Use within 60 days of your first game. The clock doesn't start until you play.",
    "Unused, a pack expires 12 months after purchase.",
    "You pull the lane nets back and wheel the bowling machines aside, and put both back before your time ends.",
    "Field credits can't be used for single lanes, and lane packs can't be used for the whole field.",
    "Cancel up to 24 hours before and the credit comes back.",
    "No password: book with your email and a code we send you.",
  ]);
  for (const line of C.whatYouGet(f5)) assert.doesNotMatch(line, /\bcourts?\b|\b(?:one|1) lane\b/);
  assert.equal(C.perHourLine(f5), "Per field-hour $127.00 — peak hours are $150.00 by card");
  const c5 = offers.find((o) => o.sportId === CRICKET && o.credits === 5);
  assert.equal(C.perHourLine(c5), "Per hour $55.00 — peak hours are $65.00 by card");
  assert.equal(C.whatYouGet(c5)[0], "5 bookings of one lane for one hour. Two lanes, or two hours, use two.");

  const sizes = offers.filter((o) => o.sportId === FIELD);
  assert.deepEqual(C.sizeTile(sizes[2]), ["20 credits", "$2,080.00", "$104.00 an hour", "Books 240 days ahead"]);
  assert.equal(C.sportTilePrice(sizes.map((o) => o.priceCents)), "from $635.00");
  assert.equal(
    C.bookingAndChanges(sizes)[0],
    "Book up to 60 days ahead with a 5-pack, 120 with a 10-pack, or 240 with a 20-pack (card bookings open 30 days ahead).",
  );
  assert.equal(C.bookingAndChanges(sizes)[1], "Every game must fall within your pack's 60, 120 or 240 days from your first game.");
  assert.equal(C.packSportsLine(["Badminton", "Cricket", "Squash", "Field"]), "Court packs are for badminton, cricket, squash and the whole field.");
  assert.match(C.PACK_BUY_COPY.alreadyHaveField, /^Already have a field pack\? Book the field and choose “My court pack” when you pay\.$/);
  assert.doesNotMatch(C.PACK_BUY_COPY.lead, /five|ten|\d/i);
});

test("copy: How to use your pack — the field's own step and rule while one is on sale; a field-only size says so", () => {
  const offers = V.toOffers(OFFERS_JSON).offers;
  const { steps, rules } = C.howToUsePack(offers);
  assert.equal(
    steps[1],
    "Choose your sport, date, time, courts or lanes and hours (1 credit = 1 court or lane for 1 hour, whole hours only). For a field pack, choose “Field”: 1 credit = the whole field (all three lanes) for 1 hour.",
  );
  assert.equal(
    rules,
    "A 5-pack is good for 60 days from your first game, a 10-pack for 120 and a field 20-pack for 240. Book up to 60, 120 or 240 days ahead. Unused packs expire 12 months after purchase. One sport per pack. Field credits can't be used for single lanes, and lane packs can't be used for the whole field.",
  );
  // Field packs alone on sale: the field's step only.
  const only = C.howToUsePack(offers.filter((o) => o.sportId === FIELD));
  assert.equal(only.steps[1], "Choose “Field”, the date, time and hours (1 credit = the whole field (all three lanes) for 1 hour, whole hours only).");
  assert.match(only.rules, /^A 5-pack is good for 60 days from your first game, a 10-pack for 120 and a 20-pack for 240\./);
  // No field on sale: word for word what it was (court-pack.test.mjs pins the full text).
  const lanes = C.howToUsePack(offers.filter((o) => o.sportId !== FIELD));
  assert.doesNotMatch([...lanes.steps, lanes.rules].join(" "), /field/i);
});

test("copy: the gift card says hours of the whole field, and to choose “Field” on the form", () => {
  assert.equal(C.giftCardWhat(5, "Field", "Exton Sports Center"), "5 hours of the whole field (all three cricket lanes) at Exton Sports Center");
  assert.equal(C.giftCardWhat(5, "Cricket", "Exton Sports Center", "field"), "5 hours of the whole field (all three cricket lanes) at Exton Sports Center");
  assert.equal(C.giftCardWhat(5, "Cricket", "Exton Sports Center"), "5 hours of cricket at Exton Sports Center");
  assert.equal(
    C.giftCardBookWith("m•••@example.com", "field"),
    "Choose “Field”, pick a day and time, then under “How do you want to pay?” choose “My court pack”. Each credit is the whole field for one hour; to confirm, we email a 6‑digit code to m•••@example.com — no password.",
  );
  const src = code(read("app/court-packs/gift-card/page.tsx"));
  assert.match(src, /giftCardWhat\(c\.credits, c\.sport, c\.clubName, c\.hallKey\)/);
  assert.match(src, /giftCardBookWith\(c\.recipientEmailMasked, packUnit\(c\)\)/);
});

/* ── 7. rendered: /court-packs, the pack page, PackConfirm, the cards ──────────────── */

async function renderBuyPage(searchParams = {}) {
  process.env.EXTON_RELAY_SECRET = SECRET;
  globalThis.__test.headers = { "x-real-ip": "203.0.113.9" };
  stubFetch(() => ({ body: OFFERS_JSON }));
  const Page = (await import("../../app/court-packs/page.tsx")).default;
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(searchParams) }));
  return { html, text: textOf(html) };
}

test("/court-packs: Field is a fourth sport tile, two by two; its 20-pack is choosable and everything under it is the field's", async () => {
  const { html, text } = await renderBuyPage({ sport: FIELD, credits: "20" });
  assert.deepEqual(radios(html, "sport").map((r) => r.value), [BADMINTON, CRICKET, SQUASH, FIELD]);
  assert.deepEqual(radios(html, "sport").filter((r) => r.checked).map((r) => r.value), [FIELD]);
  assert.deepEqual(radios(html, "size").map((r) => r.value), ["5", "10", "20"]);
  assert.deepEqual(radios(html, "size").filter((r) => r.checked).map((r) => r.value), ["20"]);
  // Four sports lay out two by two; three sizes in one row.
  assert.match(html, /grid-template-columns:repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(html, /grid-template-columns:repeat\(3, minmax\(0, 1fr\)\)/);
  for (const s of [
    "Field from $635.00",
    "20 credits $2,080.00 $104.00 an hour Books 240 days ahead",
    "Field 20-pack",
    "Per field-hour $104.00 — peak hours are $150.00 by card",
    "20 hours of the whole field (all three cricket lanes).",
    "Use within 240 days of your first game.",
    "Book up to 60 days ahead with a 5-pack, 120 with a 10-pack, or 240 with a 20-pack",
    "Pay $2,080.00",
    "Already have a field pack? Book the field and choose “My court pack” when you pay.",
    "a field 20-pack for 240",
    "Field credits can't be used for single lanes, and lane packs can't be used for the whole field.",
    "Packs of one-hour bookings",
  ]) assert.ok(text.includes(s), `missing: ${s}`);
  assert.ok(hrefs(html).includes(`${APP_FORM}?pay=pack&sport_id=hall%3Afield`), hrefs(html).join("\n"));
  assert.doesNotMatch(text, /Five or ten/);

  // A lane sport on the same page: its own words and link, as before.
  const lane = await renderBuyPage({ sport: CRICKET, credits: "5" });
  assert.ok(lane.text.includes("Already have a pack? Book a court and choose “My court pack” when you pay."));
  assert.ok(hrefs(lane.html).includes(`${APP_FORM}?pay=pack&sport_id=${CRICKET}`));
  assert.ok(lane.text.includes("Per hour $55.00"));
});

test("BuyForm: up to three tiles a row, four as two by two — the size row is never squeezed", () => {
  const src = code(read("app/court-packs/BuyForm.tsx"));
  assert.match(src, /export const colsOf = \(n: number\) => \(n === 4 \? 2 : Math\.max\(1, Math\.min\(n, 3\)\)\);/);
  assert.match(src, /gridTemplateColumns: `repeat\(\$\{colsOf\(n\)\}, minmax\(0, 1fr\)\)`/);
});

async function renderPackPage(quoteBody, sel = SEL_FIELD) {
  park(sel);
  globalThis.__test.headers = { "x-real-ip": "203.0.113.9" };
  const calls = stubFetch(() => ({ body: quoteBody }));
  const Page = (await import("../../app/my-bookings/pack/page.tsx")).default;
  const html = renderToStaticMarkup(await Page());
  return { html, text: textOf(html), calls };
}

test("pack page, a field slot: the whole field, two ticks (terms and setup), Book · use 2 credits", async () => {
  const { html, text, calls } = await renderPackPage(quote());
  // The platform was asked about the field by its id, like any slot.
  assert.deepEqual(JSON.parse(calls[0].init.body).sel, SEL_FIELD);
  assert.match(text, /The whole field \(all three lanes\), 6:00 PM–8:00 PM, \w{3}, \w{3} \d{1,2} · 2 credits · By card \$300\.00/);
  assert.ok(text.includes("Setting up the field"));
  for (const s of C.hallSetup("field").steps) assert.ok(text.includes(s), s);
  assert.ok(text.includes(C.hallSetup("field").tick));
  assert.match(html, /<input[^>]*name="agreeSetup"[^>]*>/);
  assert.doesNotMatch(html, /<input[^>]*name="agreeSetup"[^>]*checked/);
  assert.ok(text.includes("Book · use 2 credits"));
  assert.ok(text.includes("This booking is $300.00 by card — your pack saves you $46.00."));
  assert.doesNotMatch(text, /field fields|3 field|cricket lanes,/);
});

test("pack page, a field slot with a stray bm=1: no ball machine — a hall never has one, and nothing says “lane”", async () => {
  const machine = { available: true, cents: 2000, centsPerHour: 2000, videoUrl: null };
  const { html, text } = await renderPackPage(quote({ ballMachine: machine }), { ...SEL_FIELD, ballMachine: true });
  assert.doesNotMatch(text, /ball machine|your lane/i);
  assert.doesNotMatch(html, /data-ball-machine/);
  assert.ok(text.includes("Setting up the field"));
});

test("pack page, a lane slot: no setup box — the page it always was", async () => {
  const LANE = { sport: "Cricket", sportId: CRICKET, unit: "lane", courts: 1, hours: 1, whenText: "x", credits: 1, cardTotalCents: 5500, creditValueCents: 5500, savesCents: 0 };
  const sel = { ...SEL_FIELD, sportId: CRICKET, hours: 1, courts: 1 };
  const { html, text } = await renderPackPage(quote({ slot: LANE, packs: [], choice: { ...CHOICE, packName: "Cricket 5-pack" } }), sel);
  assert.doesNotMatch(html, /agreeSetup|data-hall-setup/);
  assert.doesNotMatch(text, /Setting up the field/);
});

test("pack page, a field slot refused or signed out: every way back to the form opens it on the field", async () => {
  const wrong = await renderPackPage(quote({ choice: null, refusal: { reason: "wrong_sport", sports: ["Cricket"] } }));
  assert.ok(wrong.text.includes("Your pack is for cricket, and this is the whole field (all three lanes). Lane and court packs can't book the whole field."));
  const card = hrefs(wrong.html).find((u) => u.startsWith(APP_FORM));
  assert.ok(card, "the Pay by card link");
  assert.equal(new URL(card).searchParams.get("sport_id"), "hall:field");

  const none = await renderPackPage(quote({ session: "none", email: undefined, packs: undefined, choice: undefined }));
  const links = hrefs(none.html).filter((u) => u.startsWith(APP_FORM));
  assert.ok(links.length > 0);
  for (const u of links) assert.equal(new URL(u).searchParams.get("sport_id"), "hall:field", u);
});

test("PackConfirm: Book needs the setup tick for the field, sends agreeSetup only then, and the booked screen says “Field · All three lanes”", async () => {
  const src = code(read("app/my-bookings/_components/PackConfirm.tsx"));
  assert.match(src, /if \(setup && !agreeSetup\) \{\s*setResult\(\{ status: "setup_required" \}\);\s*return;\s*\}/);
  assert.match(src, /\.\.\.\(setup && agreeSetup \? \{ agreeSetup: true \} : \{\}\)/);
  assert.match(src, /field=\{setup !== null\}/);
  assert.match(code(read("app/my-bookings/pack/page.tsx")), /setup=\{setup\}/);

  const { Booked } = await import("../../app/my-bookings/_components/PackConfirm.tsx");
  const props = { email: "a•••@example.com", bookAgainUrl: B.bookWithPackUrl(FIELD, null, "field"), clock: "provisional", insideCutoff: false, phone: "484-252-2523" };
  const v = V.toBooked(200, BOOKED);
  const field = renderToStaticMarkup(h(Booked, { ...props, v, field: true }));
  assert.ok(textOf(field).includes("Field All three lanes"), textOf(field));
  assert.doesNotMatch(textOf(field), /CRICKET 1/);
  assert.ok(hrefs(field).includes(`${APP_FORM}?pay=pack&sport_id=hall%3Afield`));
  // Without `field`: the lanes by name, exactly as before.
  const lanes = renderToStaticMarkup(h(Booked, { ...props, v }));
  assert.ok(textOf(lanes).includes("Courts CRICKET 1, CRICKET 2, CRICKET 3"));
  assert.equal(lanes, renderToStaticMarkup(h(Booked, { ...props, v, field: false })));
});

test("My bookings: a field pack's card says “Book the field with my pack”; a field series reads “Field (all three lanes)”", async () => {
  const Card = (await import("../../app/my-bookings/_components/PackCard.tsx")).default;
  const card = renderToStaticMarkup(h(Card, { pack: V.toPack(FIELD_PACK) }));
  assert.ok(textOf(card).includes("Book the field with my pack"));
  assert.ok(hrefs(card).includes(`${APP_FORM}?pay=pack&sport_id=hall%3Afield`));

  const row = {
    seriesId: SERIES, sport: "Field", whenText: "Mon, Dec 28 · 6:00–8:00 PM", startsAt: "2026-12-28T23:00:00Z",
    cancelBy: "2026-12-27T23:00:00Z", cancelByText: "Sun, Dec 27, 6:00 PM", courts: ["CRICKET 1", "CRICKET 2", "CRICKET 3"],
    amountPaidCents: 0, status: "active", cancellable: true, blockedReason: null,
    paidWith: "pack", credits: 2, packName: "Field 5-pack", packRef: "PK-FLD001", hallKey: "field",
  };
  const view = V.toView({ club: { name: "Exton Sports Center", phone: "(484) 252-2523" }, email: null, cutoffHours: 24, bookings: [row] });
  const Row = (await import("../../app/my-bookings/_components/BookingRow.tsx")).default;
  const t = textOf(renderToStaticMarkup(h(Row, { booking: view.bookings[0], phone: "(484) 252-2523", cutoffHours: 24 })));
  assert.ok(t.includes("Field · Mon, Dec 28 · 6:00–8:00 PM"), t);
  assert.ok(t.includes("Field (all three lanes)"));
  assert.ok(t.includes("Paid with Field 5-pack · 2 credits"));
  assert.doesNotMatch(t, /CRICKET 1/);
  assert.match(code(read("app/my-bookings/_components/BookingRow.tsx")), /packConfirmText\(b\.credits!, keptValidUntil, b\.courts\.length, packUnit\(b\)\)/);
});

test("ready page: a field pack's “Book your first game” opens the form on the field", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  globalThis.__test.headers = { "x-real-ip": "203.0.113.9" };
  stubFetch(() => ({ body: { state: "active", sport: "Field", sportId: FIELD, hallKey: "field", credits: 20, priceCents: 208000, maskedEmail: "a•••@example.com", name: "Field 20-pack", windowDays: 240 } }));
  const Page = (await import("../../app/my-bookings/pack/ready/page.tsx")).default;
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ cs: "cs_test_a1B2c3" }) }));
  const t = textOf(html);
  assert.ok(t.includes("Field 20-pack"));
  assert.ok(t.includes("240 days from your first game"));
  assert.ok(hrefs(html).includes(`${APP_FORM}?pay=pack&sport_id=hall%3Afield`), hrefs(html).join("\n"));
});

/* ── 8. the entry links: the home page's Field row and /field-video ────────────────── */

test("the home page's Field row and /field-video link “Field packs” to /court-packs/field — behind FIELD_PACKS_LIVE only", () => {
  const hero = code(read("app/components/Hero.tsx"));
  assert.match(hero, /\{r\.sport === "Field" && FIELD_PACKS_LIVE && \(\s*<a\s+href=\{FIELD_PACKS_PATH\}[\s\S]{0,400}?>\s*Field packs\s*<\/a>/);
  assert.equal(hero.match(/href=\{FIELD_PACKS_PATH\}/g).length, 1);
  // The video's own link is untouched (lib/field-video.test.mjs pins it).
  assert.match(hero, /r\.sport === "Field" && \(\s*<a\s+href=\{FIELD_VIDEO_PATH\}/);

  const page = code(read("app/field-video/page.tsx"));
  assert.match(page, /\{FIELD_PACKS_LIVE && \(\s*<a href=\{FIELD_PACKS_PATH\} className=\{OUTLINED\}>\s*<span[^>]*>Field packs<\/span>\s*<\/a>\s*\)\}/);
  // Both import the switch and the path from lib/booking.ts — no literal /court-packs here
  // (pack-buy.test.mjs keeps every other entry link behind PACKS_LIVE) — and the switch is off.
  for (const src of [hero, page]) {
    assert.match(src, /FIELD_PACKS_LIVE, FIELD_PACKS_PATH \} from "(?:\.\.\/\.\.\/lib|@\/lib)\/booking"/);
    assert.doesNotMatch(src, /["'`]\/court-packs/);
  }
  assert.equal(B.FIELD_PACKS_LIVE, true);
});

/* ── 9. the review's fixes (2026-12-21) ────────────────────────────────────────────── */

// The app's own card link on a slot problem for the field, as it builds it (orangish-app
// lib/guest-court-slot.ts resolveHallSlot: request.sportId is the form's 'hall:field'; and
// lib/court-pack-rules.ts bookCourtUrl writes its colons back unescaped).
const APP_FIELD_CARD = `${APP_FORM}?sport_id=hall:field&date=2027-01-09&start_time=18:00&hours=2&courts=3`;
const PART_BOOKED = { code: "not_enough_courts", message: "Part of the hall is booked then. Choose another time." };
const problemQuote = (over = {}) => ({ slotProblem: PART_BOOKED, terms: TERMS, session: "none", ...over });

test("toQuote: a slot problem on the field still names the hall — its own hallKey, or the form choice in the platform's card link", () => {
  const v = V.toQuote(problemQuote({ cardUrl: APP_FIELD_CARD }), SEL_FIELD);
  assert.equal(v.slot, null);
  assert.equal(v.hallKey, "field");
  // The card link is still built HERE from the parked slot — the platform's URL is only read for its sport_id.
  assert.equal(v.cardUrl, B.bookByCardUrl(SEL_FIELD, "field"));
  assert.equal(V.toQuote(problemQuote({ hallKey: "field" }), SEL_FIELD).hallKey, "field");
  assert.equal(V.toQuote(problemQuote({ cardUrl: `${APP_FORM}?sport_id=hall%3Afield&courts=3` }), SEL_FIELD).hallKey, "field");
  // A key that is not a hall this site can word and book, or a link that names none: no hall.
  for (const bad of ["throwball", "Field", "hall:field", "", 7, true]) {
    assert.equal("hallKey" in V.toQuote(problemQuote({ hallKey: bad, cardUrl: APP_FIELD_CARD }), SEL_FIELD), false, String(bad));
  }
  for (const u of [`${APP_FORM}?sport_id=hall%3Athrowball`, `${APP_FORM}?sport_id=${FIELD}`, `${APP_FORM}?sport_id=hall%3AField`, "not a url", 42, `${APP_FORM}?x=${"a".repeat(2001)}&sport_id=hall%3Afield`]) {
    assert.equal("hallKey" in V.toQuote(problemQuote({ cardUrl: u }), SEL_FIELD), false, String(u).slice(0, 80));
  }
  // A lane's slot problem: nothing changes.
  const laneSel = { ...SEL_FIELD, sportId: CRICKET, hours: 1, courts: 2 };
  const lane = V.toQuote(problemQuote({ cardUrl: `${APP_FORM}?sport_id=${CRICKET}&courts=2` }), laneSel);
  assert.equal("hallKey" in lane, false);
  assert.equal(lane.cardUrl, B.bookByCardUrl(laneSel));
  // With a slot only the slot says: a lane slot is never made the field by a stray link.
  const LANE = { sport: "Cricket", sportId: CRICKET, unit: "lane", courts: 2, hours: 1, whenText: "x", credits: 2, cardTotalCents: 11000, creditValueCents: 5500, savesCents: 0 };
  assert.equal("hallKey" in V.toQuote({ slot: LANE, terms: TERMS, session: "none", cardUrl: APP_FIELD_CARD, hallKey: "field" }, laneSel), false);
  assert.equal(V.toQuote(quote(), SEL_FIELD).hallKey, "field");
});

test("pack page, “Part of the hall is booked then.”: Pick another time opens the form on the FIELD, in pack mode — not its first sport", async () => {
  const { html, text } = await renderPackPage(problemQuote({ cardUrl: APP_FIELD_CARD }));
  assert.ok(text.includes(PART_BOOKED.message));
  const links = hrefs(html).filter((u) => u.startsWith(APP_FORM));
  assert.equal(links.length, 1);
  const u = new URL(links[0]);
  assert.equal(u.searchParams.get("pay"), "pack");
  assert.equal(u.searchParams.get("sport_id"), "hall:field");
  assert.equal(u.searchParams.get("date"), SEL_FIELD.date);
  assert.equal(u.searchParams.has("courts"), false);

  // A lane's slot problem: the link it always was (the parked id, its courts).
  const laneSel = { ...SEL_FIELD, sportId: CRICKET, hours: 1, courts: 2 };
  const lane = await renderPackPage(problemQuote({ cardUrl: `${APP_FORM}?sport_id=${CRICKET}&courts=2` }), laneSel);
  const laneLinks = hrefs(lane.html).filter((x) => x.startsWith(APP_FORM));
  assert.deepEqual(laneLinks, [B.bookWithPackUrl(CRICKET, laneSel)]);
  assert.match(code(read("app/my-bookings/pack/page.tsx")), /<PickAnother sel=\{sel\} hallKey=\{view\.hallKey \?\? null\} className=\{BTN_PRIMARY\} \/>/);
});

test("My bookings: the app's own field row — sport “Field (all three lanes)”, no hallKey — reads as the field, never “Courts: CRICKET 1…”", async () => {
  const row = {
    seriesId: SERIES, sport: "Field (all three lanes)", whenText: "Sat, Jan 9 · 6:00–8:00 PM", startsAt: "2027-01-09T23:00:00Z",
    cancelBy: "2027-01-08T23:00:00Z", cancelByText: "Fri, Jan 8, 6:00 PM", courts: ["CRICKET 1", "CRICKET 2", "CRICKET 3"],
    amountPaidCents: 0, status: "active", cancellable: true, blockedReason: null,
    paidWith: "pack", credits: 2, packName: "Field 5-pack", packRef: "PK-FLD001",
  };
  const view = V.toView({ club: { name: "Exton Sports Center", phone: "(484) 252-2523" }, email: null, cutoffHours: 24, bookings: [row] });
  const b = view.bookings[0];
  assert.equal(b.hallKey, "field");
  assert.equal(b.sport, "Field (all three lanes)", "the platform's text is kept");
  assert.equal(C.bookingTitle(b), "Field · Sat, Jan 9 · 6:00–8:00 PM");
  assert.equal(C.bookingWhere(b), "Field (all three lanes)");
  const Row = (await import("../../app/my-bookings/_components/BookingRow.tsx")).default;
  const t = textOf(renderToStaticMarkup(h(Row, { booking: b, phone: "(484) 252-2523", cutoffHours: 24 })));
  assert.ok(t.includes("Field · Sat, Jan 9 · 6:00–8:00 PM"), t);
  assert.equal(t.split("Field (all three lanes)").length - 1, 1, "said once, under the title");
  assert.doesNotMatch(t, /CRICKET 1|Courts:/);
  // Only "Field" or "Field (…)" is the field; a lane or court row is the object it was.
  for (const sport of ["Cricket", "Fielder", "Field hockey", "Badminton (doubles)", "Cricket (Field)"]) {
    const v = V.toView({ club: { name: "Exton Sports Center", phone: "(484) 252-2523" }, email: null, cutoffHours: 24, bookings: [{ ...row, sport }] });
    assert.equal("hallKey" in v.bookings[0], false, sport);
    assert.equal(C.bookingTitle(v.bookings[0]), `${sport} · Sat, Jan 9 · 6:00–8:00 PM`);
  }
});

test("a Field 20-pack's bars fit a 360 px phone: past 12 credits 8 px blocks and 4 px gaps; 5- and 10-packs as before", async () => {
  const { PackBar } = await import("../../app/my-bookings/_components/PackConfirm.tsx");
  const { PackMeter, BAR_COMPACT_OVER } = await import("../../app/my-bookings/_components/PackCard.tsx");
  assert.equal(BAR_COMPACT_OVER, 12);
  const barOf = (total) => renderToStaticMarkup(h(PackBar, { left: total - 1, total }));
  const blocks = (html) => [...html.matchAll(/<span[^>]*data-bar-credit[^>]*>/g)].map((m) => m[0]);
  const twenty = barOf(20);
  assert.equal(blocks(twenty).length, 20);
  assert.match(twenty, /<div class="flex flex-wrap gap-1 my-2"/);
  for (const b of blocks(twenty)) assert.match(b, /\bmin-w-\[8px\]/);
  for (const total of [5, 10]) {
    const html = barOf(total);
    assert.match(html, /<div class="flex flex-wrap gap-1\.5 my-2"/);
    for (const b of blocks(html)) assert.match(b, /\bmin-w-\[10px\]/);
  }
  const meter = renderToStaticMarkup(h(PackMeter, { left: 19, total: 20 }));
  assert.match(meter, /class="flex flex-wrap gap-\[4px\] my-2\.5"/);
  assert.equal([...meter.matchAll(/min-width:8px/g)].length, 20);
  assert.match(renderToStaticMarkup(h(PackMeter, { left: 9, total: 10 })), /class="flex flex-wrap gap-\[6px\] my-2\.5"/);
  // Twenty at their narrowest: 236 px, inside the ember card on a 360 px phone (about 294 px).
  assert.ok(20 * 8 + 19 * 4 <= 294);
  // PackConfirm is "use client": the threshold lives in PackCard, which a server page may import.
  assert.match(read("app/my-bookings/_components/PackConfirm.tsx"), /import \{ BAR_COMPACT_OVER \} from "\.\/PackCard";/);
  assert.doesNotMatch(read("app/my-bookings/_components/PackCard.tsx"), /^"use client"/);
});
