/* Gift court packs on the site, 2026-12-17.
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   Aniket, 17 Dec 2026: "design a gift pack for people who want to gift a 5 or 10 pack" → "Yes,
   build it"; on sale until 3 Jan; "we should start promoting it tomorrow - 18th. So make it start
   from the 18th". The platform owns the gift (orangish-app court_pack_gifts); the site shows the
   option, relays it, shows the gift receipt screen and the printable card. Pinned here, with the same harness as pack-buy.test.mjs (pages RENDERED,
   routes CALLED, fetch stubbed — nothing leaves this machine):
     • the rules (lib/my-bookings/gift.ts): names, message, addresses, the date choices, the window;
     • the allow-lists (view.ts): gifts on the offers, gift on the purchase, the card — the card and
       the ready page never carry a price to the recipient, a whole address, or a sign-in;
     • the relay: a gift goes to the platform clean, with `email` the RECIPIENT, or not at all;
     • the pages: the buy form's gift fields, the ready page's gift screen (no "Book your first
       game") and the card (no price, a QR, private headers). The home page's dated notice is
       lib/holiday-promo.test.mjs. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/* ── the harness (as pack-buy.test.mjs) ─────────────────────────────────── */

const stub = (src) => "data:text/javascript," + encodeURIComponent(src);
const STUBS = {
  "next/headers": stub(`
    export async function cookies() {
      const jar = globalThis.__test?.cookies ?? {};
      return { get: (n) => (Object.hasOwn(jar, n) ? { name: n, value: jar[n] } : undefined) };
    }
    export async function headers() { return new Headers(globalThis.__test?.headers ?? {}); }`),
  "next/navigation": stub(`
    export function useRouter() {
      return globalThis.__test?.router ?? { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} };
    }
    export function usePathname() { return globalThis.__test?.pathname ?? "/"; }`),
  "next/link": stub(`import m from ${JSON.stringify(pathToFileURL(join(ROOT, "node_modules/next/link.js")).href)};
    export default m.default ?? m;`),
  // next/image wants Next's image config; a plain <img> is all a render test needs.
  "next/image": stub(`export default function Image({ src, alt, width, height, className }) {
      return globalThis.__h("img", { src, alt, width, height, className });
    }`),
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

process.env.ORANGISH_API_BASE = "https://platform.test";
delete process.env.EXTON_RELAY_SECRET;
delete process.env.NEXT_PUBLIC_ORANGISH_APP_URL;

const { createElement: h } = await import("react");
globalThis.__h = h;
const { renderToStaticMarkup } = await import("react-dom/server");
const GF = await import("./gift.ts");
const V = await import("./view.ts");
const C = await import("./copy.ts");
const B = await import("../booking.ts");
const G = await import("./guard.ts");
const P = await import("./platform.ts");
const O = await import("../opening.ts");

const mod = (p) => import(`../../${p}`);
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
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
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ── fixtures ──────────────────────────────────────────────────────────── */

const SECRET = "s".repeat(40);
const OWN = "https://www.extonsports.com";
const BADMINTON = "bfff160c-1111-4c2b-9e1f-0a1b2c3d4e5f";
const CRICKET = "4b0c1d1b-3333-4c2b-9e1f-0a1b2c3d4e5f";
const PACK_ID = "6f1c2d3e-4a5b-4c6d-8e7f-90a1b2c3d4e5";
// The platform's token: the pack id, then base64url of a 16-byte HMAC tag (22 characters).
const TOKEN = `${PACK_ID}.AbCdEfGhIjKlMnOpQr_-9w`;
const STRIPE = "https://checkout.stripe.com/c/pay/cs_test_a1B2c3#fidkdWxOYHwnPyd1blpxYHZxWjA0";
const CS = "cs_test_a1B2c3";
// The platform's start link: its booking form with the pack switch on (orangish-app packBookUrl).
const START = `https://app.orangish.io/book-court/exton-sports?pay=pack&sport_id=${BADMINTON}`;

const OFFERS_JSON = {
  offers: [
    { sportId: BADMINTON, sport: "Badminton", name: "Badminton 5-pack", credits: 5, priceCents: 20000, perHourCents: 4000, cardStandardCents: 4000, cardPeakCents: 4500, windowDays: 60, unusedMonths: 12 },
    { sportId: BADMINTON, sport: "Badminton", name: "Badminton 10-pack", credits: 10, priceCents: 35000, perHourCents: 3500, cardStandardCents: 4000, cardPeakCents: 4500, windowDays: 120, unusedMonths: 12 },
    { sportId: CRICKET, sport: "Cricket", name: "Cricket 5-pack", credits: 5, priceCents: 27500, perHourCents: 5500, cardStandardCents: 5500, cardPeakCents: 6500, windowDays: 60, unusedMonths: 12 },
  ],
  terms: { version: "2026-12-17-1", title: "Exton Sports — court pack terms", sections: [{ heading: "One sport", body: "A pack covers one sport." }] },
};
const OFFERS = V.toOffers(OFFERS_JSON).offers;

const GIFT = { recipientName: "Maya Patel", fromName: "Priya", buyerEmail: "priya@example.com", message: "Happy holidays!", deliverOn: "2026-12-25" };
const CARD = {
  clubName: "Exton Sports Center", recipientName: "Maya Patel", fromName: "Priya", message: "Happy holidays!\nSee you on court.",
  sport: "Badminton", credits: 5, useBy: "2027-12-18", deliverOn: "2026-12-25", recipientEmailMasked: "m•••@example.com", startUrl: START,
  windowDays: 60,
};

function stubFetch(responder) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const r = await responder(String(url), init);
    if (r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body ?? null), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  };
  return calls;
}

beforeEach(() => {
  globalThis.__test = { cookies: {}, headers: { "x-real-ip": "203.0.113.9" } };
  delete process.env.EXTON_RELAY_SECRET;
  G.resetLimits();
  stubFetch(() => new Error("no network in tests"));
});

/* ── the rules (gift.ts) ───────────────────────────────────────────────── */

test("names: trimmed, one space between words, no control or invisible characters, 1–60", () => {
  assert.equal(GF.cleanGiftName("  Maya \n\t Patel  "), "Maya Patel");
  assert.equal(GF.cleanGiftName("Ma\u200Bya\u202E"), "Maya");
  assert.equal(GF.cleanGiftName("\uFEFFMaya\u00AD\u2066\u200F"), "Maya");
  assert.equal(GF.cleanGiftName("Ma\u0000ya"), "Ma ya");
  assert.equal(GF.cleanGiftName("x".repeat(60)), "x".repeat(60));
  for (const bad of ["", "   ", "\u200B", "x".repeat(61), 42, null, undefined]) assert.equal(GF.cleanGiftName(bad), null, JSON.stringify(bad));
});

test("the message: lines kept, at most one blank line, control characters gone, up to 300", () => {
  assert.equal(GF.cleanGiftMessage("  Happy holidays!  \r\n\r\n\r\n\r\nSee you on court.  "), "Happy holidays!\n\nSee you on court.");
  assert.equal(GF.cleanGiftMessage("tab\there\u0007"), "tab here");
  assert.equal(GF.cleanGiftMessage(undefined), "");
  assert.equal(GF.cleanGiftMessage(null), "");
  assert.equal(GF.cleanGiftMessage("   "), "");
  assert.equal(GF.cleanGiftMessage("x".repeat(300)), "x".repeat(300));
  assert.equal(GF.cleanGiftMessage("x".repeat(301)), null);
  assert.equal(GF.cleanGiftMessage(["x"]), null);
});

test("the message: at most 8 lines, blank ones counted, so the card prints on one page", () => {
  assert.equal(GF.GIFT_MESSAGE_LINES, 8);
  const eight = "Dear Maya,\n\nMerry Christmas!\nHappy New Year!\nSee you on court.\n\nLove,\nMom & Dad";
  assert.equal(GF.giftMessageLines(eight), 8);
  assert.equal(GF.cleanGiftMessage(eight), eight);
  // The review's note: 12 short lines, 145 characters — under 300, but two pages printed.
  const twelve = "Dear Maya,\n\nMerry Christmas!\nHappy New Year!\nHave fun\non court.\nWe are proud\nof you.\nSee you soon.\n\nLove,\nMom & Dad";
  assert.equal(GF.giftMessageLines(twelve), 12);
  assert.equal(GF.cleanGiftMessage(twelve), null);
  assert.equal(GF.cleanGiftMessage("a\nb\nc\nd\ne\nf\ng\nh\ni"), null);
  assert.deepEqual(GF.parseGift({ ...GIFT, message: twelve }, "maya@example.com"), { ok: false, error: "gift_message" });
  // Counted after the tidy: runs of blank lines are one, blank lines at the ends go.
  const padded = "\n\nHi\n\n\n\nthere\n\n\n";
  assert.equal(GF.giftMessageLines(padded), 3);
  assert.equal(GF.cleanGiftMessage(padded), "Hi\n\nthere");
  assert.equal(GF.giftMessageLines(""), 0);
  assert.equal(GF.giftMessageLines("   \n  "), 0);
  assert.equal(GF.giftMessageLines(undefined), 0);
  assert.equal(GF.giftMessageLines("One line, however long it wraps."), 1);
});

test("the zero-width joiner and non-joiner stay: joined emoji and names are not split", () => {
  // Written as escapes, never the characters themselves. Mx Claus (person, ZWJ, tree), the
  // rainbow flag (flag, VS16, ZWJ, rainbow), a family, and a Persian name with a ZWNJ.
  const santa = "\u{1F9D1}\u200D\u{1F384}";
  const rainbow = "\u{1F3F3}\uFE0F\u200D\u{1F308}";
  const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
  const msg = `Merry Christmas ${santa} ${rainbow}\nLove, ${family}`;
  assert.equal(GF.cleanGiftMessage(msg), msg);
  assert.equal(GF.cleanGiftName(`Sam ${santa}`), `Sam ${santa}`);
  assert.equal(GF.cleanGiftName("\u0645\u06CC\u200C\u0631\u0648\u062F"), "\u0645\u06CC\u200C\u0631\u0648\u062F");
  // The marks that can reverse or hide text still go, beside a joined emoji.
  assert.equal(GF.cleanGiftMessage(`Hi\u202E ${santa}\u200B`), `Hi ${santa}`);
});

test("parseGift: a good gift comes back clean; the buyer's address lower-cased; no message, no key", () => {
  const r = GF.parseGift({ ...GIFT, recipientName: " Maya  Patel ", buyerEmail: " Priya@Example.com " }, "maya@example.com");
  assert.deepEqual(r, { ok: true, gift: { ...GIFT, recipientName: "Maya Patel" } });
  const none = GF.parseGift({ ...GIFT, message: "  " }, "maya@example.com");
  assert.equal(none.ok && "message" in none.gift, false);
  // Unknown keys never come through.
  const extra = GF.parseGift({ ...GIFT, priceCents: 1, holderEmail: "x@y.z" }, "maya@example.com");
  assert.deepEqual(Object.keys(extra.gift).sort(), ["buyerEmail", "deliverOn", "fromName", "message", "recipientName"]);
});

test("parseGift: the first thing wrong, in the form's order — and the same address twice is refused", () => {
  const cases = [
    [{ ...GIFT, recipientName: "" }, "gift_recipient_name"],
    [{ ...GIFT, fromName: "x".repeat(61) }, "gift_from_name"],
    [{ ...GIFT, buyerEmail: "not-an-email" }, "gift_buyer_email"],
    [{ ...GIFT, buyerEmail: "MAYA@example.com " }, "gift_same_email"],
    [{ ...GIFT, message: "x".repeat(301) }, "gift_message"],
    [{ ...GIFT, deliverOn: "2026-02-30" }, "gift_date"],
    [{ ...GIFT, deliverOn: "25 Dec" }, "gift_date"],
    [null, "gift_recipient_name"],
  ];
  for (const [g, error] of cases) assert.deepEqual(GF.parseGift(g, " maya@EXAMPLE.com"), { ok: false, error }, error);
  // With the window: today ≤ deliverOn ≤ until.
  const w = { today: "2026-12-18", until: "2027-01-03" };
  assert.equal(GF.parseGift({ ...GIFT, deliverOn: "2026-12-17" }, "maya@example.com", w).ok, false);
  assert.equal(GF.parseGift({ ...GIFT, deliverOn: "2027-01-04" }, "maya@example.com", w).ok, false);
  assert.equal(GF.parseGift({ ...GIFT, deliverOn: "2027-01-03" }, "maya@example.com", w).ok, true);
  assert.equal(GF.parseGift({ ...GIFT, deliverOn: "2026-12-18" }, "maya@example.com", w).ok, true);
});

test("the gift option shows only while the platform says open AND today is on or before its last day", () => {
  assert.equal(GF.giftsOpen({ open: true, until: "2027-01-03" }, "2026-12-18"), true);
  assert.equal(GF.giftsOpen({ open: true, until: "2027-01-03" }, "2027-01-03"), true);
  assert.equal(GF.giftsOpen({ open: true, until: "2027-01-03" }, "2027-01-04"), false);
  assert.equal(GF.giftsOpen({ open: false, until: "2027-01-03" }, "2026-12-18"), false);
  assert.equal(GF.giftsOpen({ open: true, until: "soon" }, "2026-12-18"), false);
  assert.equal(GF.giftsOpen(null, "2026-12-18"), false);
  assert.equal(GF.giftsOpen(undefined, "2026-12-18"), false);
});

test("Send it: Today always; Christmas morning only while 25 Dec is ahead and in the window; a date up to the last day", () => {
  assert.deepEqual(GF.giftDateChoices("2026-12-18", "2027-01-03"), { christmas: "2026-12-25", newYear: "2027-01-01", min: "2026-12-18", max: "2027-01-03" });
  // New Year's Day: next 1 Jan while ahead and in the window; none on 1 Jan itself or after.
  assert.equal(GF.giftDateChoices("2026-12-26", "2027-01-03").newYear, "2027-01-01");
  assert.equal(GF.giftDateChoices("2026-12-31", "2027-01-03").newYear, "2027-01-01");
  assert.equal(GF.giftDateChoices("2027-01-01", "2027-01-03").newYear, null);
  assert.equal(GF.giftDateChoices("2027-01-02", "2027-01-03").newYear, null);
  assert.equal(GF.giftDateChoices("2026-12-18", "2026-12-31").newYear, null);
  assert.equal(GF.giftDateChoices("2026-12-24", "2027-01-03").christmas, "2026-12-25");
  // On the 25th itself "Today" is Christmas morning; after it, there is none.
  assert.equal(GF.giftDateChoices("2026-12-25", "2027-01-03").christmas, null);
  assert.equal(GF.giftDateChoices("2026-12-26", "2027-01-03").christmas, null);
  assert.equal(GF.giftDateChoices("2027-01-02", "2027-01-03").christmas, null);
  // A window that ends before Christmas offers none.
  assert.equal(GF.giftDateChoices("2026-12-18", "2026-12-24").christmas, null);
  // The last day: only today is left to pick (the form then hides "Pick a date").
  const last = GF.giftDateChoices("2027-01-03", "2027-01-03");
  assert.equal(last.min, last.max);

  assert.equal(GF.deliverOnFor("today", "", "2026-12-20", "2027-01-03"), "2026-12-20");
  assert.equal(GF.deliverOnFor("christmas", "", "2026-12-20", "2027-01-03"), "2026-12-25");
  assert.equal(GF.deliverOnFor("christmas", "", "2026-12-26", "2027-01-03"), null);
  assert.equal(GF.deliverOnFor("date", "2026-12-31", "2026-12-20", "2027-01-03"), "2026-12-31");
  for (const bad of ["", "2026-12-19", "2027-01-04", "2026-13-01"]) assert.equal(GF.deliverOnFor("date", bad, "2026-12-20", "2027-01-03"), null, bad);
});

test("the card token: the platform's '<pack id>.<MAC>' shape only, and the card page's path", () => {
  assert.equal(GF.isGiftToken(TOKEN), true);
  for (const bad of ["", PACK_ID, `${PACK_ID}.short`, `${PACK_ID}.${"a".repeat(129)}`, `not-a-uuid.${"a".repeat(43)}`, `${PACK_ID}.abc$def+ghijklmnop/q`, `${TOKEN}\n`, null]) {
    assert.equal(GF.isGiftToken(bad), false, String(bad));
  }
  assert.equal(GF.giftCardPath(TOKEN), `/court-packs/gift-card?t=${TOKEN}`);
  assert.equal(B.PACK_GIFT_CARD_PATH, `${B.PACK_PATH}/gift-card`);
});

test("the start link: https on this site or the platform's own origin only, never anything else", () => {
  const app = B.BOOK_COURT_URL;
  for (const ok of [START, "https://www.extonsports.com/my-bookings", "https://extonsports.com/my-bookings"]) {
    assert.equal(GF.startHref(ok, app), new URL(ok).href, ok);
  }
  for (const bad of [
    "http://www.extonsports.com/my-bookings", "https://evil.example/x", "https://www.extonsports.com.evil.example/",
    "https://user:pw@www.extonsports.com/", "https://www.extonsports.com:8443/", "javascript:alert(1)", "/my-bookings", "", 42,
  ]) assert.equal(GF.startHref(bad, app), null, String(bad));
  assert.equal(GF.shortUrl("https://www.extonsports.com/my-bookings"), "extonsports.com/my-bookings");
  assert.equal(GF.shortUrl("https://www.extonsports.com/"), "extonsports.com");
  assert.equal(GF.shortUrl("https://app.orangish.io/book-court/exton-sports?pay=pack"), "app.orangish.io/book-court/exton-sports");
});

/* ── the allow-lists (view.ts) ─────────────────────────────────────────── */

test("toOffers: gifts {open, until} come through when valid — and an answer without them is the view it was", () => {
  assert.deepEqual(V.toOffers({ ...OFFERS_JSON, gifts: { open: true, until: "2027-01-03", from: "2026-12-18", secret: 1 } }).gifts, { open: true, until: "2027-01-03" });
  assert.deepEqual(V.toOffers({ ...OFFERS_JSON, gifts: { open: false, until: "2027-01-03" } }).gifts, { open: false, until: "2027-01-03" });
  for (const bad of [null, undefined, { open: "yes", until: "2027-01-03" }, { open: true, until: "2027-02-30" }, { open: true }, "open"]) {
    const v = V.toOffers({ ...OFFERS_JSON, gifts: bad });
    assert.deepEqual(Object.keys(v).sort(), ["offers", "terms"], JSON.stringify(bad));
  }
});

test("toPurchase: a gift brings the recipient's name, MASKED address, date and card token — nothing else", () => {
  const base = { state: "active", sport: "Badminton", credits: 5, priceCents: 20000, maskedEmail: "m•••@example.com", sportId: BADMINTON, name: "Badminton 5-pack" };
  const v = V.toPurchase({ ...base, gift: { recipientName: "Maya Patel", recipientEmailMasked: "m•••@example.com", deliverOn: "2026-12-25", cardToken: TOKEN, buyerEmail: "priya@example.com", message: "hi" } });
  assert.deepEqual(v.gift, { recipientName: "Maya Patel", recipientEmailMasked: "m•••@example.com", deliverOn: "2026-12-25", cardToken: TOKEN });
  // A whole address, a bad date or a bad token is dropped on its own: still a gift.
  const bad = V.toPurchase({ ...base, gift: { recipientName: "Maya", recipientEmailMasked: "maya@example.com", deliverOn: "Christmas", cardToken: "javascript:1" } });
  assert.deepEqual(bad.gift, { recipientName: "Maya", recipientEmailMasked: null, deliverOn: null, cardToken: null });
  // No gift: no key at all, so an ordinary purchase is exactly the view it was.
  assert.equal("gift" in V.toPurchase(base), false);
  assert.equal("gift" in V.toPurchase({ ...base, gift: null }), false);
});

test("toGiftCard: names, hours, the masked address and a start link on this site — no price, no whole address", () => {
  const v = V.toGiftCard({ ...CARD, priceCents: 20000, buyerEmail: "priya@example.com", holderEmail: "maya@example.com", code: "123456" });
  assert.deepEqual(v, { ...CARD });
  assert.doesNotMatch(JSON.stringify(v), /20000|priya@|maya@example|123456/);
  assert.equal(V.toGiftCard({ ...CARD, recipientEmailMasked: "maya@example.com" }).recipientEmailMasked, null);
  assert.equal(V.toGiftCard({ ...CARD, startUrl: "https://evil.example/" }).startUrl, null);
  assert.equal(V.toGiftCard({ ...CARD, useBy: "next year" }).useBy, null);
  assert.equal(V.toGiftCard({ ...CARD, clubName: undefined }).clubName, "Exton Sports Center");
  for (const k of ["recipientName", "fromName", "sport", "credits"]) assert.equal(V.toGiftCard({ ...CARD, [k]: undefined }), null, k);
  assert.equal(V.toGiftCard({ ...CARD, credits: 21 }), null);
  assert.equal(V.toGiftCard(null), null);
});

/* ── the words (copy.ts) ───────────────────────────────────────────────── */

test("the ready page's gift line: the MASKED recipient and the day — 'today' when it goes now", () => {
  assert.equal(C.giftBoughtLine("m•••@example.com", "2026-12-25", "2026-12-18"), "We'll email m•••@example.com on Friday, December 25.");
  assert.equal(C.giftBoughtLine("m•••@example.com", "2026-12-18", "2026-12-18"), "We'll email m•••@example.com today.");
  assert.equal(C.giftBoughtLine(null, null, "2026-12-18"), "We'll email them.");
  assert.equal(C.giftWhenTile("today", "2026-12-18"), "Dec 18");
  assert.equal(C.giftWhenTile("christmas", "2026-12-25"), "Dec 25");
  assert.equal(C.giftWhenTile("date", "2027-01-03"), "Until Jan 3");
  // Under the message box: both limits, characters and lines.
  assert.equal(C.giftMessageCount(45, 300, 3, 8), "45 / 300 characters · 3 / 8 lines");
  assert.match(C.GIFT_COPY.messageTooLong, /300 characters and 8 lines/);
});

test("the card's words: hours not dollars, the use-by date in full, the masked address to book with", () => {
  assert.equal(C.giftCardWhat(5, "Badminton", "Exton Sports Center"), "5 hours of badminton at Exton Sports Center");
  assert.equal(C.giftCardWhat(1, "Cricket", "Exton Sports Center"), "1 hour of cricket at Exton Sports Center");
  assert.equal(C.giftCardUseBy("2027-12-18"), "Unused, it can be started until December 18, 2027.");
  assert.equal(C.giftCardUseBy("2027-12-18", 120), "Unused, it can be started until December 18, 2027; once started, it lasts 120 days.");
  assert.equal(C.giftCardUseBy(null, 60), null);
  // A start link on this site is typed as it is; the platform's booking form is reached from this
  // site's own booking button, word for word the button's label.
  assert.equal(C.giftCardHow("https://www.extonsports.com/my-bookings"), "How to start: scan or visit extonsports.com/my-bookings");
  assert.equal(C.giftCardHow(START), `How to start: scan the code, or go to extonsports.com and choose “${C.PACK_HOWTO_LABELS.siteBook}”.`);
  assert.match(C.giftCardBookWith("m•••@example.com", "lane"), /choose “My court pack”\. Each credit is one lane for one hour; to confirm, we email a 6‑digit code to m•••@example\.com/);
  assert.match(C.giftCardBookWith(null, "court"), /code to your email/);
  for (const s of Object.values(C.GIFT_COPY)) {
    if (typeof s === "string") assert.doesNotMatch(s, /\$\d/, s);
  }
});

test("the form's sentences for each gift error, and the platform's", () => {
  assert.equal(C.giftFormMessage("gift_same_email", "2027-01-03"), C.GIFT_COPY.sameEmail);
  assert.equal(C.giftFormMessage("gift_date", "2027-01-03"), "Pick a day to send it, from today to Jan 3, 2027.");
  // The platform's words, word for word (orangish-app CP_GIFT_MESSAGES).
  assert.equal(C.GIFT_COPY.sameEmail, 'Their email and your email are the same. A pack for yourself is a normal purchase: turn off "This is a gift".');
  assert.equal(C.checkoutMessage("gifts_closed"), C.GIFT_COPY.closed);
  assert.equal(C.checkoutMessage("gift_invalid"), C.GIFT_COPY.badGift);
  for (const e of ["gifts_closed", "gift_invalid", "gift_same_email"]) assert.match(C.checkoutMessage(e), /[Nn]othing was charged/, e);
});

/* ── the relay ─────────────────────────────────────────────────────────── */

function buyReq(body) {
  return new Request(`${OWN}/api/court-packs/checkout`, {
    method: "POST",
    headers: { origin: OWN, "content-type": "application/json", "x-real-ip": "203.0.113.9" },
    body: JSON.stringify(body),
  });
}
const BUY = { sportId: BADMINTON, credits: 5, email: "maya@example.com", agreeTerms: true, termsVersion: "2026-12-17-1" };

test("checkout: a gift goes to the platform clean, beside the RECIPIENT as the holder email", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  const calls = stubFetch(() => ({ status: 200, body: { url: STRIPE } }));
  const { POST } = await mod("app/api/court-packs/checkout/route.ts");
  const res = await POST(buyReq({ ...BUY, gift: { ...GIFT, fromName: "  Priya ", buyerEmail: "PRIYA@example.com", extra: 1 } }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { url: STRIPE });
  assert.equal(calls.length, 1);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.email, "maya@example.com");
  assert.deepEqual(sent.gift, GIFT);
});

test("checkout: no gift, no `gift` key — an ordinary sale is the call it was", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  const calls = stubFetch(() => ({ status: 200, body: { url: STRIPE } }));
  const { POST } = await mod("app/api/court-packs/checkout/route.ts");
  for (const body of [BUY, { ...BUY, gift: null }]) {
    G.resetLimits();
    assert.equal((await POST(buyReq(body))).status, 200);
  }
  for (const c of calls) assert.equal("gift" in JSON.parse(c.init.body), false);
});

test("checkout: a gift that is not the shape, or the buyer's own address as the recipient's, never leaves the site", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  const calls = stubFetch(() => ({ status: 200, body: { url: STRIPE } }));
  const { POST } = await mod("app/api/court-packs/checkout/route.ts");
  const cases = [
    [{ ...GIFT, recipientName: "" }, "gift_invalid"],
    [{ ...GIFT, deliverOn: "tomorrow" }, "gift_invalid"],
    [{ ...GIFT, message: "x".repeat(301) }, "gift_invalid"],
    ["a gift", "gift_invalid"],
    [{ ...GIFT, buyerEmail: "Maya@Example.com" }, "gift_same_email"],
  ];
  for (const [gift, error] of cases) {
    G.resetLimits();
    const res = await POST(buyReq({ ...BUY, gift }));
    assert.equal(res.status, 400, error);
    assert.deepEqual(await res.json(), { error });
  }
  assert.equal(calls.length, 0);
});

test("checkout: the platform's gift refusals come back as themselves (nothing was charged)", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  for (const [status, error] of [[409, "gifts_closed"], [400, "gift_invalid"], [400, "gift_same_email"], [409, "gift_window"]]) {
    stubFetch(() => ({ status, body: { error, message: "plain words from the platform" } }));
    const r = await P.packCheckout({ ...BUY, gift: GIFT }, "203.0.113.9");
    assert.deepEqual(r, { ok: false, error: error === "gift_window" ? "try_again" : error }, error);
  }
});

test("packGiftCard: only a token of the right shape is sent, with the relay secret; 404 is 'not found'", async () => {
  process.env.EXTON_RELAY_SECRET = SECRET;
  let calls = stubFetch(() => ({ status: 200, body: CARD }));
  assert.deepEqual(await P.packGiftCard("junk", "203.0.113.9"), { kind: "not_found" });
  assert.equal(calls.length, 0);

  const r = await P.packGiftCard(TOKEN, "203.0.113.9");
  assert.deepEqual(r, { kind: "ok", view: CARD });
  const u = new URL(calls[0].url);
  assert.equal(`${u.origin}${u.pathname}`, "https://platform.test/api/public/court-packs/gift-card");
  assert.equal(u.searchParams.get("club"), "exton-sports");
  assert.equal(u.searchParams.get("t"), TOKEN);
  assert.equal(calls[0].init.headers["x-exton-relay-secret"], SECRET);
  assert.equal(calls[0].init.headers["x-exton-client-ip"], "203.0.113.9");
  assert.equal(calls[0].init.cache, "no-store");

  stubFetch(() => ({ status: 404, body: { error: "not_available" } }));
  assert.deepEqual(await P.packGiftCard(TOKEN, "1.2.3.4"), { kind: "not_found" });
  for (const reply of [{ status: 500 }, { status: 429 }, { status: 200, body: { recipientName: "x" } }, new Error("down")]) {
    stubFetch(() => reply);
    assert.deepEqual(await P.packGiftCard(TOKEN, "1.2.3.4"), { kind: "unavailable" });
  }
  delete process.env.EXTON_RELAY_SECRET;
  calls = stubFetch(() => ({ status: 200, body: CARD }));
  assert.deepEqual(await P.packGiftCard(TOKEN, "1.2.3.4"), { kind: "unavailable" });
  assert.equal(calls.length, 0);
});

/* ── the buy form ──────────────────────────────────────────────────────── */

async function renderForm(props = {}) {
  const Form = (await mod("app/court-packs/BuyForm.tsx")).default;
  return renderToStaticMarkup(h(Form, { offers: OFFERS, termsVersion: "2026-12-17-1", initialSportId: BADMINTON, ...props }));
}

test("BuyForm: no gift window, no gift tick — the form is the one it was", async () => {
  const html = await renderForm();
  assert.doesNotMatch(html, /name="gift"/);
  assert.doesNotMatch(textOf(html), /This is a gift|Their email/);
});

test("BuyForm: in the window the tick is there and OFF; ?gift=1 turns it on, with the fields in the spec's order", async () => {
  const off = await renderForm({ gifts: { today: "2026-12-18", until: "2027-01-03" } });
  assert.match(off, /<input[^>]*type="checkbox"[^>]*name="gift"/);
  assert.doesNotMatch(off, /<input[^>]*name="gift"[^>]*checked/);
  assert.match(textOf(off), /Your email/);
  assert.doesNotMatch(textOf(off), /Their email/);

  const on = await renderForm({ gifts: { today: "2026-12-18", until: "2027-01-03" }, initialGift: true });
  const t = textOf(on);
  const order = [C.GIFT_COPY.theirName, C.GIFT_COPY.theirEmail, C.GIFT_COPY.fromName, C.GIFT_COPY.yourEmail, C.GIFT_COPY.message, C.GIFT_COPY.deliverOn]
    .map((s) => t.indexOf(s));
  assert.ok(order.every((i) => i >= 0), JSON.stringify(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(t, new RegExp(esc(C.GIFT_COPY.theirEmailHelp)));
  assert.match(t, new RegExp(esc(C.GIFT_COPY.yourEmailHelp)));
  // The holder field is the same one, relabelled.
  assert.equal([...on.matchAll(/name="email"/g)].length, 1);
  assert.match(on, /maxLength="300"/);
  assert.match(t, /0 \/ 300/);
  // Deliver on (2026-12-17, Aniket: "default to the day of the booking"): one date field, on the
  // 18th starting on the 18th, from the 18th to Jan 3, with a Christmas Day button and the help line.
  assert.match(on, /<input[^>]*type="date"[^>]*min="2026-12-18"[^>]*max="2027-01-03"[^>]*value="2026-12-18"/);
  assert.match(t, /Christmas Day New Year's Day/);
  assert.match(t, new RegExp(esc(C.GIFT_COPY.deliverOnHelp)));
  assert.doesNotMatch(t, /Send it|Pick a date|Christmas morning/);
  // The price is still the pack's and Pay says it.
  assert.match(t, /Pay \$200\.00/);
});

test("BuyForm: after Christmas no Christmas Day button; on the last day the date can only be that day", async () => {
  const afterHtml = await renderForm({ gifts: { today: "2026-12-26", until: "2027-01-03" }, initialGift: true });
  assert.doesNotMatch(textOf(afterHtml), /Christmas Day/);
  assert.match(textOf(afterHtml), /New Year's Day/);
  const jan1 = textOf(await renderForm({ gifts: { today: "2027-01-01", until: "2027-01-03" }, initialGift: true }));
  assert.doesNotMatch(jan1, /Christmas Day|New Year's Day/);
  assert.match(afterHtml, /<input[^>]*type="date"[^>]*min="2026-12-26"[^>]*max="2027-01-03"[^>]*value="2026-12-26"/);
  const lastHtml = await renderForm({ gifts: { today: "2027-01-03", until: "2027-01-03" }, initialGift: true });
  assert.doesNotMatch(textOf(lastHtml), /Christmas Day|New Year's Day/);
  assert.match(lastHtml, /<input[^>]*type="date"[^>]*min="2027-01-03"[^>]*max="2027-01-03"[^>]*value="2027-01-03"/);
});

test("BuyForm: Pay checks the gift as the platform will and sends it beside the rest — never a price", () => {
  const src = code(read("app/court-packs/BuyForm.tsx"));
  assert.match(src, /parseGift\(\s*\{ recipientName, fromName, buyerEmail, message: giftMessage, deliverOn \},\s*email,/);
  assert.match(src, /\.\.\.\(gift \? \{ gift \} : \{\}\)/);
  // "Today" is the club's today at the press, not the page's.
  assert.match(src, /const today = clubToday\(\);/);
  assert.doesNotMatch(src, /localStorage|sessionStorage|history\.(push|replace)State/);
});

test("BuyForm: a gift's personal price is THEIRS — the line under Their email says so", () => {
  const src = code(read("app/court-packs/BuyForm.tsx"));
  assert.match(src, /\{personalOnPage && \(\s*<p[^>]*>\s*\{giftOn \? GIFT_COPY\.theirPriceApplied : PACK_BUY_COPY\.personalApplied\}/);
  assert.equal(C.GIFT_COPY.theirPriceApplied, "Their price for this email is applied.");
  assert.equal(C.validWindowText(60, "their"), "60 days from their first game");
  assert.equal(C.validWindowText(120), "120 days from your first game");
});

test("/court-packs passes the gift window only while gifts are open, and ?gift=1 as the tick's start", () => {
  const src = code(read("app/court-packs/page.tsx"));
  assert.match(src, /giftsOpen\(onSale\.gifts, today\)/);
  assert.match(src, /const initialGift = sp\.gift === "1";/);
  assert.match(src, /gifts=\{gifts\}\s*initialGift=\{initialGift\}/);
});

/* ── the ready page ────────────────────────────────────────────────────── */

async function renderReady(purchase) {
  process.env.EXTON_RELAY_SECRET = SECRET;
  stubFetch((url) => (/purchase$/.test(url) ? { status: 200, body: purchase } : { status: 200, body: OFFERS_JSON }));
  const Page = (await mod("app/my-bookings/pack/ready/page.tsx")).default;
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ cs: CS }) }));
}
const today = O.clubDate(new Date());
const later = GF.addDays(today, 3);
const BOUGHT = {
  state: "active", sport: "Badminton", credits: 5, priceCents: 17000, maskedEmail: "m•••@example.com", sportId: BADMINTON,
  name: "Badminton 5-pack", windowDays: 60, couponCode: "HOLIDAY5", listPriceCents: 20000,
};

test("ready, a gift: 'Gift bought', the masked recipient and the day, Print the gift card — no 'Book your first game'", async () => {
  const html = await renderReady({ ...BOUGHT, gift: { recipientName: "Maya Patel", recipientEmailMasked: "m•••@example.com", deliverOn: later, cardToken: TOKEN } });
  const t = textOf(html);
  assert.match(t, new RegExp(`^${esc(C.GIFT_COPY.readyTitle)}`));
  assert.match(t, new RegExp(esc(`Gift bought We'll email m•••@example.com on ${C.longDayText(later)}.`)));
  assert.match(t, new RegExp(esc(C.GIFT_COPY.onTheirWay)));
  assert.match(t, /For Maya Patel/);
  assert.match(t, /Paid \$170\.00 by card/);
  assert.match(t, /HOLIDAY5 — you saved \$30\.00/);
  assert.ok(hrefs(html).includes(`/court-packs/gift-card?t=${TOKEN}`));
  assert.match(t, new RegExp(esc(C.GIFT_COPY.printCard)));
  // Nothing that books as, or signs in as, the recipient.
  assert.doesNotMatch(t, new RegExp(`${esc(C.PACK_BUY_COPY.bookFirst)}|${esc(C.PACK_BUY_COPY.receiptNote)}`));
  assert.equal(hrefs(html).some((x) => x.includes("book-court") || x.includes("/my-bookings")), false);
  assert.doesNotMatch(t, /Email m•••/);
  // The buyer never plays it: the window runs from THEIR first game.
  assert.match(t, /Valid 60 days from their first game/);
  assert.doesNotMatch(t, /your first game/);
});

test("ready, a gift sent today says 'today'; one without a card token has no print button", async () => {
  const t1 = textOf(await renderReady({ ...BOUGHT, gift: { recipientName: "Maya", recipientEmailMasked: "m•••@example.com", deliverOn: today, cardToken: TOKEN } }));
  assert.match(t1, /We'll email m•••@example\.com today\./);
  const html = await renderReady({ ...BOUGHT, gift: { recipientName: "Maya", recipientEmailMasked: "m•••@example.com", deliverOn: today, cardToken: null } });
  assert.doesNotMatch(textOf(html), new RegExp(esc(C.GIFT_COPY.printCard)));
  assert.match(textOf(html), new RegExp(esc(C.GIFT_COPY.onTheirWay)));
});

test("ready, an ordinary pack is unchanged: Book your first game, the Email row", async () => {
  const t = textOf(await renderReady(BOUGHT));
  assert.match(t, new RegExp(esc(C.PACK_BUY_COPY.readyTitle)));
  assert.match(t, new RegExp(esc(C.PACK_BUY_COPY.bookFirst)));
  assert.match(t, /Email m•••@example\.com/);
  assert.doesNotMatch(t, /Gift bought/);
  assert.match(t, /Valid 60 days from your first game/);
});

test("ready, a gift still setting up: the 'on its way' line names no address (the masked one is the recipient's)", () => {
  const src = code(read("app/my-bookings/pack/ready/page.tsx"));
  assert.match(src, /<PurchaseStatus maskedEmail=\{v\.gift \? null : v\.maskedEmail\}/);
});

/* ── the card ──────────────────────────────────────────────────────────── */

async function renderCard(t, reply) {
  process.env.EXTON_RELAY_SECRET = SECRET;
  const calls = stubFetch(() => reply);
  const Page = (await mod("app/court-packs/gift-card/page.tsx")).default;
  return { html: renderToStaticMarkup(await Page({ searchParams: Promise.resolve(t === undefined ? {} : { t }) })), calls };
}

test("the card: who it is for, hours not dollars, from whom, the message, a QR and the address to type — no price", async () => {
  const { html, calls } = await renderCard(TOKEN, { status: 200, body: { ...CARD, priceCents: 20000 } });
  assert.equal(calls.length, 1);
  const t = textOf(html);
  assert.match(t, /A gift for Maya Patel/);
  assert.match(t, /5 hours of badminton at Exton Sports Center/);
  assert.match(t, /From Priya/);
  assert.match(html, /Happy holidays!\nSee you on court\./);
  assert.match(t, /How to start: scan the code, or go to extonsports\.com and choose “Book a court or lane”\./);
  assert.match(t, /under “How do you want to pay\?” choose “My court pack”/);
  assert.match(t, /we email a 6‑digit code to m•••@example\.com/);
  assert.match(t, /Unused, it can be started until December 18, 2027; once started, it lasts 60 days\./);
  assert.match(t, /4 Tabas Lane, Building 2, Exton, PA 19341/);
  assert.match(t, /extonsports\.com/);
  assert.match(html, /<svg[^>]*role="img"[^>]*aria-label="QR code: start booking with this pack"/);
  assert.match(html, /<path d="M\d+ \d+h\d+v1h-\d+z/);
  assert.match(html, /src="\/favicon\.png"/);
  // No price, no sign-in link, no code: the recipient may be the one holding it.
  assert.doesNotMatch(t, /\$|200\.00|\b\d{6}\b/);
  assert.equal(hrefs(html).some((x) => /my-bookings\/link|\?t=|code=/.test(x)), false);
});

test("the card: a malformed token is 'can't find' with no call; the platform's 404 too; an outage says try again", async () => {
  for (const t of [undefined, "junk", ["a", "b"]]) {
    const { html, calls } = await renderCard(t, { status: 200, body: CARD });
    assert.equal(calls.length, 0);
    assert.match(textOf(html), /We can't find that gift card\./);
  }
  assert.match(textOf((await renderCard(TOKEN, { status: 404, body: {} })).html), /We can't find that gift card\./);
  assert.match(textOf((await renderCard(TOKEN, { status: 503, body: {} })).html), /We can't show the gift card right now\./);
  // A start link off this site and the platform: no QR, no "scan or visit".
  const { html } = await renderCard(TOKEN, { status: 200, body: { ...CARD, startUrl: "https://evil.example/" } });
  assert.doesNotMatch(html, /<svg/);
  assert.doesNotMatch(textOf(html), /scan or visit/);
});

test("the card is private: noindex, no-store and no-referrer by path, disallowed for robots, and no analytics", async () => {
  const { metadata, dynamic } = await mod("app/court-packs/gift-card/page.tsx");
  assert.deepEqual(metadata.robots, { index: false, follow: false });
  assert.equal(dynamic, "force-dynamic");
  const rules = await (await mod("next.config.ts")).default.headers();
  const r = rules.find((x) => x.source === "/court-packs/gift-card");
  assert.ok(r, "no header rule for the card");
  for (const [k, v] of [["Cache-Control", "private, no-store"], ["Referrer-Policy", "no-referrer"], ["X-Robots-Tag", "noindex, nofollow"]]) {
    assert.ok(r.headers.some((x) => x.key === k && x.value === v), k);
  }
  // The rest of /court-packs stays public.
  assert.equal(rules.some((x) => x.source === "/court-packs" || x.source === "/court-packs/:path*"), false);
  const robots = (await mod("app/robots.ts")).default();
  assert.ok(robots.rules[0].disallow.includes("/court-packs/gift-card"));
  assert.match(code(read("app/components/SiteChrome.tsx")), /PRIVATE_PATHS = \[[^\]]*PACK_GIFT_CARD_PATH\]/);
  // Its print button is the only client part; the page itself is a server page.
  assert.doesNotMatch(read("app/court-packs/gift-card/page.tsx"), /^"use client"/);
  assert.match(read("app/court-packs/gift-card/gift-card.module.css"), /@page\s*\{\s*size:\s*letter;/);
});
