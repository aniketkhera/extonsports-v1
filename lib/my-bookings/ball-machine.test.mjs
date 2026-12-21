/* The cricket ball machine on a pack booking, extonsports.com side, 2026-12-18.
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   Aniket, 2026-12-18: "With every cricket booking (with a pack or otherwise), ask if they need
   a ball machine. If they check that box, that will be $20 for the hour." orangish-app
   docs/ball-machine.md, "Contract (server)": the app's pack handoff link carries bm=1; this
   site parks it with the slot, shows the machine on the Book screen when the quote offers one,
   sends `ballMachine: true` on the book relay, and sends the guest to the machine's own Stripe
   Checkout once the lane is booked — or says plainly that no machine was free.

   Same harness as ./pack-integration.test.mjs: .tsx through the repo's TypeScript, next/*
   stubbed, global fetch stubbed, so no call leaves this machine.

   Everything here passes `tsc` when broken: drop bm from the cookie and the guest's tick is
   lost between the app and the Book button; send the parked wish without the page's say-so and
   a guest told "no ball machine is free" lands on a Checkout; follow a URL the platform sent
   unchecked and a planted link takes the guest off to anywhere; let a malformed machine field
   null the quote and a cricket lane can't be booked at all; mention a machine when bm is absent
   and every pack booking changes. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/* ── the harness (as ./pack-integration.test.mjs) ── */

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

/* ── fixtures ──────────────────────────────────────────────────────────── */

const OWN = "https://www.extonsports.com";
const CRICKET = "4b0c1d1b-3333-4c2b-9e1f-0a1b2c3d4e5f";
const LANE = "aaaa160c-2222-4c2b-9e1f-0a1b2c3d4e5f";
const SERIES = "3f2b6c1e-8a4d-4c2b-9e1f-0a1b2c3d4e5f";
const TOKEN = "A".repeat(20) + "_-" + "b".repeat(21);
const KEY = "Ab3_-cdEfGhIjKlMnOpQrS";
const SEL = { sportId: CRICKET, date: "2026-12-28", startTime: "18:00", hours: 1, courts: 1, preferCourtId: null };
const SEL_BM = { ...SEL, ballMachine: true };
const GOOD_QS = `s=${CRICKET}&d=2026-12-28&t=18:00&h=1&n=1`;
const SLOT = {
  sport: "Cricket", sportId: CRICKET, unit: "lane", courts: 1, hours: 1,
  whenText: "Mon, Dec 28 · 6:00–7:00 PM", credits: 1, cardTotalCents: 5500, creditValueCents: 5500, savesCents: 0,
};
const TERMS = { version: "2026-10-13-3", url: "/book-court/exton-sports/terms" };
const VIDEO = "https://youtu.be/BallMachine1";
const MACHINE = { available: true, cents: 2000, centsPerHour: 2000, videoUrl: VIDEO };
const CHOICE = {
  packName: "Cricket 5-pack", creditsLeftAfter: 3, creditsTotal: 5, validUntilText: "Feb 1", clock: "started",
  clockText: "60 days from your first game on Dec 3",
};
const PACK = {
  ref: "PK-ABC123", sport: "Cricket", sportId: CRICKET, name: "Cricket 5-pack",
  creditsTotal: 5, creditsLeft: 4, creditsBooked: 0, status: "active",
  validUntil: "2027-02-01", validUntilText: "Feb 1", clock: "started",
  clockText: "60 days from your first game on Dec 3", unusedUntilText: "Feb 1", uses: [],
};
const quote = (over = {}) => ({
  slot: SLOT, terms: TERMS, session: "match", email: "a•••@example.com", packs: [PACK], choice: CHOICE, refusal: null,
  ...over,
});
const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_test_a1B2c3D4#fidkdWxOYHwnPyd1blpxYHZxWjA0";
const BOOKED = {
  status: "booked",
  booking: { seriesId: SERIES, whenText: "Mon, Dec 28 · 6:00–7:00 PM", courts: ["CRICKET 1"], credits: 1, lightsNote: null },
  pack: { name: "Cricket 5-pack", creditsLeft: 3, creditsTotal: 5, validUntilText: "Feb 1", clockText: null, clock: "started" },
};

/** Every Set-Cookie on a response, by name: { value, attrs (lower-case keys) }. */
function cookiesOf(res) {
  const out = {};
  for (const line of res.headers.getSetCookie()) {
    const [pair, ...rest] = line.split(/;\s*/);
    const i = pair.indexOf("=");
    const attrs = {};
    for (const a of rest) {
      const j = a.indexOf("=");
      attrs[(j < 0 ? a : a.slice(0, j)).toLowerCase()] = j < 0 ? true : a.slice(j + 1);
    }
    out[pair.slice(0, i)] = { value: pair.slice(i + 1), attrs };
  }
  return out;
}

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

/* ── 1. the handoff link: bm=1 is parked with the slot ─────────────────── */

const q = (s) => new URLSearchParams(s);

test("parsePackSelection: bm=1 asks for a ball machine; bm=0 or no bm is the six-key slot exactly as before", () => {
  assert.deepEqual(S.parsePackSelection(q(`${GOOD_QS}&bm=1`)), SEL_BM);
  for (const qs of [GOOD_QS, `${GOOD_QS}&bm=0`]) {
    const sel = S.parsePackSelection(q(qs));
    assert.deepEqual(sel, SEL, qs);
    // Not even a ballMachine: false — the object (and so the cookie, the relay's sel and the
    // page's echo) is exactly what it was before 2026-12-18.
    assert.equal("ballMachine" in sel, false, qs);
  }
  assert.equal(S.parsePackSelection(q(`${GOOD_QS}&c=${LANE}&bm=1`)).preferCourtId, LANE);
});

test("parsePackSelection: a bm the app never writes, or bm twice, fails the whole link like any bad key", () => {
  for (const v of ["2", "yes", "true", "", "01", " 1", "1.0", "-1"]) {
    assert.equal(S.parsePackSelection(q(`${GOOD_QS}&bm=${encodeURIComponent(v)}`)), null, JSON.stringify(v));
  }
  assert.equal(S.parsePackSelection(q(`${GOOD_QS}&bm=1&bm=1`)), null);
  assert.equal(S.parsePackSelection(q(`${GOOD_QS}&bm=1&bm=0`)), null);
});

test("packSelCookie: bm: 1 rides in the cookie only when asked; without it the cookie is byte for byte the old one", () => {
  const withBm = S.packSelCookie(SEL_BM);
  const raw = JSON.parse(Buffer.from(withBm.value, "base64url").toString("utf8"));
  assert.deepEqual(raw, { s: CRICKET, d: "2026-12-28", t: "18:00", h: 1, n: 1, bm: 1 });
  assert.deepEqual(S.decodePackSel(withBm.value), SEL_BM);

  const plain = S.packSelCookie(SEL).value;
  const old = Buffer.from(JSON.stringify({ s: CRICKET, d: "2026-12-28", t: "18:00", h: 1, n: 1 })).toString("base64url");
  assert.equal(plain, old);
  // Same attributes either way: __Host-, httpOnly, Lax, 30 minutes.
  assert.deepEqual(withBm.options, S.packSelCookie(SEL).options);
});

test("decodePackSel: bm 1 or \"1\" asks, 0 does not, anything else nulls the cookie", () => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const base = { s: CRICKET, d: "2026-12-28", t: "18:00", h: 1, n: 1 };
  assert.deepEqual(S.decodePackSel(enc({ ...base, bm: 1 })), SEL_BM);
  assert.deepEqual(S.decodePackSel(enc({ ...base, bm: "1" })), SEL_BM);
  const none = S.decodePackSel(enc({ ...base, bm: 0 }));
  assert.deepEqual(none, SEL);
  assert.equal("ballMachine" in none, false);
  for (const bm of [2, true, "yes", -1, 0.5, null, [1]]) {
    assert.equal(S.decodePackSel(enc({ ...base, bm })), null, JSON.stringify(bm));
  }
});

test("GET /my-bookings/pack/start: bm=1 is parked with the slot; a bad bm clears the slot like any bad key", async () => {
  const start = await import("../../app/my-bookings/pack/start/route.ts");
  const res = await start.GET(new Request(`${OWN}/my-bookings/pack/start?${GOOD_QS}&bm=1&email=a%40b.com`));
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), `${OWN}/my-bookings/pack`);
  assert.deepEqual(S.decodePackSel(cookiesOf(res)[S.PACK_SEL_COOKIE].value), SEL_BM);

  for (const qs of [`${GOOD_QS}&bm=yes`, `${GOOD_QS}&bm=1&bm=1`]) {
    const bad = await start.GET(new Request(`${OWN}/my-bookings/pack/start?${qs}`));
    const c = cookiesOf(bad)[S.PACK_SEL_COOKIE];
    assert.equal(c.value, "", qs);
    assert.equal(c.attrs["max-age"], "0", qs);
  }
});

/* ── 2. the quote's ballMachine, through the allow-list ────────────────── */

test("toQuote: the platform's ballMachine comes through on 'match' and 'none' (it names no holder)", () => {
  const m = V.toQuote(quote({ ballMachine: { ...MACHINE, rentalId: SERIES, holderEmail: "x@y.com" } }), SEL);
  assert.deepEqual(m.ballMachine, MACHINE);
  const n = V.toQuote({ slot: SLOT, terms: TERMS, session: "none", ballMachine: MACHINE }, SEL);
  assert.deepEqual(n.ballMachine, MACHINE);
  // Absent → no key at all: the view is what it was.
  const plain = V.toQuote(quote(), SEL);
  assert.equal("ballMachine" in plain, false);
  assert.deepEqual(Object.keys(plain).sort(), ["cardUrl", "choice", "email", "packs", "refusal", "session", "slot", "slotProblem", "terms"]);
  assert.equal("ballMachine" in V.toQuote(quote({ ballMachine: null }), SEL), false);
});

test("toQuote: ⛔ a malformed ballMachine is DROPPED — the lane can still be booked; never a null quote", () => {
  const bad = [
    "yes", [MACHINE], { ...MACHINE, available: "yes" }, { ...MACHINE, cents: 0 }, { ...MACHINE, cents: -2000 },
    { ...MACHINE, cents: 20.5 }, { ...MACHINE, cents: "2000" }, { ...MACHINE, centsPerHour: 50 },
    { ...MACHINE, centsPerHour: 30_000 }, { available: true },
  ];
  for (const ballMachine of bad) {
    const v = V.toQuote(quote({ ballMachine }), SEL);
    assert.ok(v, JSON.stringify(ballMachine));
    assert.equal("ballMachine" in v, false, JSON.stringify(ballMachine));
    assert.deepEqual(v.choice, CHOICE);
  }
  // A slot problem has no time to rent a machine for.
  const p = V.toQuote({ slotProblem: { code: "taken", message: "Just taken." }, terms: TERMS, session: "none", ballMachine: MACHINE }, SEL);
  assert.equal("ballMachine" in p, false);
});

test("toQuote / videoHref: the how-to video is kept only as a plain https link; any other value hides the link, not the machine", () => {
  for (const ok of [VIDEO, "https://www.youtube.com/watch?v=abc", "https://www.extonsports.com/ball-machine"]) {
    assert.equal(V.videoHref(ok), new URL(ok).href, ok);
    assert.equal(V.toQuote(quote({ ballMachine: { ...MACHINE, videoUrl: ok } }), SEL).ballMachine.videoUrl, new URL(ok).href);
  }
  for (const bad of [
    "http://youtu.be/x", "javascript:alert(1)", "data:text/html,hi", "https://u:p@youtu.be/x", "https://youtu.be/a b",
    `https://youtu.be/${"x".repeat(500)}`, "//youtu.be/x", "", 7,
  ]) {
    assert.equal(V.videoHref(bad), null, String(bad).slice(0, 40));
    const v = V.toQuote(quote({ ballMachine: { ...MACHINE, videoUrl: bad } }), SEL);
    assert.deepEqual(v.ballMachine, { ...MACHINE, videoUrl: null }, String(bad).slice(0, 40));
  }
  assert.equal(V.toQuote(quote({ ballMachine: { ...MACHINE, videoUrl: null } }), SEL).ballMachine.videoUrl, null);
});

/* ── 3. the book answer's ballMachine ───────────────────────────────────── */

test("toBooked: a machine Checkout is kept only on checkout.stripe.com; paid and unavailable come through", () => {
  const v = V.toBooked(200, { ...BOOKED, ballMachine: { status: "checkout", url: CHECKOUT_URL, cents: 2000, expiresAt: "2026-12-18T20:00:00Z", rentalId: SERIES } });
  assert.deepEqual(v.ballMachine, { status: "checkout", url: CHECKOUT_URL, cents: 2000 });
  assert.equal(v.status, "booked");
  assert.deepEqual(V.toBooked(200, { ...BOOKED, status: "already", ballMachine: { status: "paid", cents: 3000 } }).ballMachine, { status: "paid", cents: 3000 });
  for (const reason of ["none_free", "not_offered", "expired", "error"]) {
    assert.deepEqual(V.toBooked(200, { ...BOOKED, ballMachine: { status: "unavailable", reason } }).ballMachine, { status: "unavailable", reason });
  }
  // A reason this site has no sentence for is still "unavailable".
  assert.deepEqual(V.toBooked(200, { ...BOOKED, ballMachine: { status: "unavailable", reason: "eaten" } }).ballMachine, { status: "unavailable", reason: "error" });
  // No machine asked for: the answer is exactly what it was.
  assert.equal("ballMachine" in V.toBooked(200, BOOKED), false);
});

test("toBooked: ⛔ a Checkout URL that is not Stripe's, or a machine that does not check out, is dropped — the booking stands", () => {
  const bad = [
    { status: "checkout", url: "https://evil.example/pay", cents: 2000 },
    { status: "checkout", url: "http://checkout.stripe.com/c/pay/cs_test_1", cents: 2000 },
    { status: "checkout", url: "https://checkout.stripe.com.evil.example/x", cents: 2000 },
    { status: "checkout", url: "https://u:p@checkout.stripe.com/x", cents: 2000 },
    { status: "checkout", url: "https://checkout.stripe.com:8443/x", cents: 2000 },
    { status: "checkout", url: "javascript:alert(1)", cents: 2000 },
    { status: "checkout", url: CHECKOUT_URL, cents: 0 },
    { status: "checkout", url: CHECKOUT_URL },
    { status: "paid", cents: -1 },
    { status: "paid" },
    { status: "held", cents: 2000 },
    "checkout",
  ];
  for (const ballMachine of bad) {
    const v = V.toBooked(200, { ...BOOKED, ballMachine });
    assert.equal(v.status, "booked", JSON.stringify(ballMachine));
    assert.equal("ballMachine" in v, false, JSON.stringify(ballMachine));
    assert.ok(v.booking, JSON.stringify(ballMachine));
  }
  // Not on a refusal or a doubt: no booking, no machine.
  assert.equal("ballMachine" in V.toBooked(409, { status: "taken", ballMachine: { status: "paid", cents: 2000 } }), false);
});

test("fromSiteBook: the browser re-reads the machine through the same allow-list", () => {
  for (const ballMachine of [
    { status: "checkout", url: CHECKOUT_URL, cents: 2000 },
    { status: "paid", cents: 2000 },
    { status: "unavailable", reason: "none_free" },
  ]) {
    const site = V.toBooked(200, { ...BOOKED, ballMachine });
    assert.deepEqual(V.fromSiteBook(200, site), site);
  }
  assert.equal("ballMachine" in V.fromSiteBook(200, { ...BOOKED, ballMachine: { status: "checkout", url: "https://evil.example/", cents: 2000 } }), false);
});

test("stripeCheckoutUrl: one check, now in view.ts, used by the pack buy relay and the machine alike", () => {
  assert.equal(V.stripeCheckoutUrl(CHECKOUT_URL), CHECKOUT_URL);
  assert.equal(V.stripeCheckoutUrl("https://evil.example/"), null);
  const platform = code(read("lib/my-bookings/platform.ts"));
  assert.doesNotMatch(platform, /function stripeCheckoutUrl/);
  assert.match(platform, /const url = stripeCheckoutUrl\(/);
});

/* ── 4. what the page shows, and what Book asks ─────────────────────────── */

test("machineOffer: nothing unless the guest asked; an offer only when the quote has one free", () => {
  assert.equal(V.machineOffer(false, MACHINE), null);
  assert.equal(V.machineOffer(false, undefined), null);
  assert.deepEqual(V.machineOffer(true, MACHINE), { kind: "offer", cents: 2000, videoUrl: VIDEO });
  assert.deepEqual(V.machineOffer(true, { ...MACHINE, videoUrl: null }), { kind: "offer", cents: 2000, videoUrl: null });
  assert.deepEqual(V.machineOffer(true, { ...MACHINE, available: false }), { kind: "none_free" });
  assert.deepEqual(V.machineOffer(true, undefined), { kind: "none_free" });
  assert.deepEqual(V.machineOffer(true, null), { kind: "none_free" });
});

test("machineOutcome: Checkout → Stripe; paid → the row; every other way, once asked → 'No ball machine was free then'", () => {
  const offer = { kind: "offer", cents: 2000, videoUrl: VIDEO };
  const booked = (ballMachine) => V.toBooked(200, ballMachine ? { ...BOOKED, ballMachine } : BOOKED);
  assert.deepEqual(V.machineOutcome(offer, booked({ status: "checkout", url: CHECKOUT_URL, cents: 2000 })), {
    kind: "checkout", url: CHECKOUT_URL, cents: 2000, videoUrl: VIDEO,
  });
  assert.deepEqual(V.machineOutcome(offer, booked({ status: "paid", cents: 2000 })), { kind: "paid", cents: 2000, videoUrl: VIDEO });
  for (const reason of ["none_free", "not_offered", "expired", "error"]) {
    assert.deepEqual(V.machineOutcome(offer, booked({ status: "unavailable", reason })), { kind: "none" }, reason);
  }
  // A platform answer with no machine at all, or one this site dropped.
  assert.deepEqual(V.machineOutcome(offer, booked(null)), { kind: "none" });
  assert.deepEqual(V.machineOutcome(offer, booked({ status: "checkout", url: "https://evil.example/", cents: 2000 })), { kind: "none" });
  // Asked, but the page already said none was free (so Book did not ask).
  assert.deepEqual(V.machineOutcome({ kind: "none_free" }, booked(null)), { kind: "none" });
  // Never asked: nothing, whatever the answer carries.
  assert.equal(V.machineOutcome(null, booked({ status: "checkout", url: CHECKOUT_URL, cents: 2000 })), null);
  // No booking: nothing about a machine.
  for (const status of ["taken", "try_again", "unknown", "no_pack"]) {
    assert.equal(V.machineOutcome(offer, { status }), null, status);
  }
});

test("copy: the sentences the spec names, word for word", () => {
  assert.equal(C.ballMachineOffer(2000), "Ball machine: $20.00, paid by card right after you book");
  assert.equal(C.ballMachineOffer(3000), "Ball machine: $30.00, paid by card right after you book");
  assert.equal(C.BALL_MACHINE_COPY.noneFreeAfter, "No ball machine was free then; your lane is booked.");
  assert.equal(C.BALL_MACHINE_COPY.video, "How to use the ball machine");
  assert.equal(C.ballMachinePaid(2000), "$20.00, paid");
  assert.equal(C.ballMachinePayButton(2000), "Pay $20.00 for the ball machine");
  assert.equal(C.ballMachineReturnNote("paid"), C.BALL_MACHINE_COPY.returnedPaid);
  assert.equal(C.ballMachineReturnNote("cancelled"), C.BALL_MACHINE_COPY.returnedCancelled);
  for (const v of [undefined, "", "1", "PAID", ["paid", "paid"]]) assert.equal(C.ballMachineReturnNote(v), null, String(v));
});

/* ── 5. the relays ──────────────────────────────────────────────────────── */

test("packBook: ballMachine: true goes top-level only when asked — the platform's `sel` never carries it", async () => {
  process.env.EXTON_RELAY_SECRET = "s".repeat(40);
  const calls = stubFetch(() => ({ body: { ...BOOKED, ballMachine: { status: "checkout", url: CHECKOUT_URL, cents: 2000 } } }));
  const input = { sel: SEL_BM, requestKey: KEY, agreeTerms: true, termsVersion: "2026-10-13-3", expectCredits: 1 };

  const v = await P.packBook({ ...input, ballMachine: true }, TOKEN, "203.0.113.9");
  assert.deepEqual(v.ballMachine, { status: "checkout", url: CHECKOUT_URL, cents: 2000 });
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.ballMachine, true);
  assert.deepEqual(sent.sel, SEL);
  assert.equal("ballMachine" in sent.sel, false);

  // Not asked (absent or false): the body has exactly the keys it always had.
  for (const extra of [{}, { ballMachine: false }]) {
    await P.packBook({ ...input, ...extra }, TOKEN, "203.0.113.9");
    const body = JSON.parse(calls.at(-1).init.body);
    assert.deepEqual(Object.keys(body).sort(), ["agreeTerms", "club", "expectCredits", "requestKey", "scope", "sel", "termsVersion"]);
  }
});

test("packQuote: a parked bm never reaches the platform's `sel`", async () => {
  process.env.EXTON_RELAY_SECRET = "s".repeat(40);
  const calls = stubFetch(() => ({ body: quote({ ballMachine: MACHINE }) }));
  const r = await P.packQuote(SEL_BM, "203.0.113.9", TOKEN);
  assert.equal(r.kind, "ok");
  assert.deepEqual(r.view.ballMachine, MACHINE);
  assert.deepEqual(JSON.parse(calls[0].init.body).sel, SEL);
});

/* ── 6. POST /api/my-bookings/pack/book ─────────────────────────────────── */

const book = await import("../../app/api/my-bookings/pack/book/route.ts");
const BODY = { sel: SEL_BM, requestKey: KEY, agreeTerms: true, termsVersion: "2026-10-13-3", expectCredits: 1, ballMachine: true };

function bookReq(body) {
  return new Request(`${OWN}/api/my-bookings/pack/book`, {
    method: "POST",
    headers: { origin: OWN, "content-type": "application/json", "sec-fetch-site": "same-origin", "x-real-ip": "203.0.113.7" },
    body: JSON.stringify(body),
  });
}
function park(sel) {
  process.env.EXTON_RELAY_SECRET = "s".repeat(40);
  globalThis.__test = { cookies: { [S.DEVICE_COOKIE]: TOKEN, [S.PACK_SEL_COOKIE]: S.packSelCookie(sel).value }, headers: {} };
}

test("book route: parked bm=1 + the page's ballMachine: true → asked; the Checkout comes back through the allow-list; slot cleared", async () => {
  park(SEL_BM);
  const calls = stubFetch(() => ({ body: { ...BOOKED, ballMachine: { status: "checkout", url: CHECKOUT_URL, cents: 2000, rentalId: SERIES } } }));
  const res = await book.POST(bookReq(BODY));
  const body = await res.json();
  assert.equal(body.status, "booked");
  assert.deepEqual(body.ballMachine, { status: "checkout", url: CHECKOUT_URL, cents: 2000 });
  assert.equal(calls.length, 1);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.ballMachine, true);
  assert.deepEqual(sent.sel, SEL);
  assert.equal(cookiesOf(res)[S.PACK_SEL_COOKIE]?.attrs["max-age"], "0");
});

test("book route: 'unavailable' is still booked — the lane stands and the slot is cleared", async () => {
  park(SEL_BM);
  stubFetch(() => ({ body: { ...BOOKED, ballMachine: { status: "unavailable", reason: "none_free" } } }));
  const res = await book.POST(bookReq(BODY));
  const body = await res.json();
  assert.equal(body.status, "booked");
  assert.deepEqual(body.ballMachine, { status: "unavailable", reason: "none_free" });
  assert.equal(cookiesOf(res)[S.PACK_SEL_COOKIE]?.attrs["max-age"], "0");
});

test("book route: ⛔ the machine is asked for only when BOTH the parked slot and the page asked", async () => {
  // The page said none was free, so it did not send ballMachine: the platform is not asked.
  park(SEL_BM);
  let calls = stubFetch(() => ({ body: BOOKED }));
  const noMachine = { ...BODY };
  delete noMachine.ballMachine;
  assert.equal((await (await book.POST(bookReq(noMachine))).json()).status, "booked");
  assert.equal("ballMachine" in JSON.parse(calls[0].init.body), false);
  G.resetLimits();
  calls = stubFetch(() => ({ body: BOOKED }));
  assert.equal((await (await book.POST(bookReq({ ...BODY, ballMachine: false }))).json()).status, "booked");
  assert.equal("ballMachine" in JSON.parse(calls[0].init.body), false);

  // No bm on the parked slot: a body that asks anyway (not from our page) is not passed on.
  park(SEL);
  calls = stubFetch(() => ({ body: BOOKED }));
  assert.equal((await (await book.POST(bookReq({ ...BODY, sel: SEL }))).json()).status, "booked");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal("ballMachine" in sent, false);
  assert.deepEqual(sent.sel, SEL);
});

test("book route: the echo's ballMachine must match the parked one (another tab re-parked), or 'changed' and no call", async () => {
  for (const [parked, shown] of [[SEL_BM, SEL], [SEL, SEL_BM], [SEL_BM, { ...SEL, ballMachine: false }]]) {
    G.resetLimits();
    park(parked);
    const calls = stubFetch(() => ({ body: BOOKED }));
    const res = await book.POST(bookReq({ ...BODY, sel: shown }));
    assert.equal((await res.json()).status, "changed", JSON.stringify(shown));
    assert.equal(calls.length, 0);
  }
});

test("book route: a ballMachine that is not a boolean is 400 (=> try again), nothing sent", async () => {
  for (const ballMachine of ["true", 1, null, {}]) {
    G.resetLimits();
    park(SEL_BM);
    const calls = stubFetch(() => ({ body: BOOKED }));
    const res = await book.POST(bookReq({ ...BODY, ballMachine }));
    assert.equal(res.status, 400, JSON.stringify(ballMachine));
    assert.equal(calls.length, 0);
  }
});

/* ── 7. rendered: the pack page, the booked screen, My bookings ─────────── */

async function renderPackPage(quoteBody, sel) {
  park(sel);
  globalThis.__test.headers = { "x-real-ip": "203.0.113.9" };
  const calls = stubFetch(() => ({ body: quoteBody }));
  const Page = (await import("../../app/my-bookings/pack/page.tsx")).default;
  const html = renderToStaticMarkup(await Page());
  return { html, text: textOf(html), calls };
}

test("pack page, bm=1 and one free: 'Ball machine: $20.00, paid by card right after you book' and the video link", async () => {
  const { html, text } = await renderPackPage(quote({ ballMachine: MACHINE }), SEL_BM);
  assert.ok(text.includes("Ball machine: $20.00, paid by card right after you book"), text.slice(0, 600));
  assert.ok(text.includes("How to use the ball machine"));
  const a = html.match(/<a [^>]*href="https:\/\/youtu\.be\/BallMachine1"[^>]*>/)?.[0];
  assert.ok(a, "no video link");
  assert.match(a, /target="_blank"/);
  assert.match(a, /rel="noopener noreferrer"/);
  assert.match(text, /Book · use 1 credit/);
  // No video set: the price, and no link.
  const noVideo = await renderPackPage(quote({ ballMachine: { ...MACHINE, videoUrl: null } }), SEL_BM);
  assert.ok(noVideo.text.includes("Ball machine: $20.00, paid by card right after you book"));
  assert.doesNotMatch(noVideo.text, /How to use the ball machine/);
});

test("pack page, bm=1 but none free (or no machine in the quote): says so, and the lane can still be booked", async () => {
  for (const body of [quote({ ballMachine: { ...MACHINE, available: false } }), quote()]) {
    const { text } = await renderPackPage(body, SEL_BM);
    assert.ok(text.includes(C.BALL_MACHINE_COPY.noneFreeBefore), text.slice(0, 600));
    assert.doesNotMatch(text, /paid by card right after you book|How to use the ball machine/);
    assert.match(text, /Book · use 1 credit/);
  }
});

test("pack page, no bm: NOTHING changes — not a word about a machine, even when the quote offers one", async () => {
  const withMachine = await renderPackPage(quote({ ballMachine: MACHINE }), SEL);
  const without = await renderPackPage(quote(), SEL);
  assert.doesNotMatch(withMachine.text, /ball machine/i);
  assert.equal(withMachine.html, without.html);
});

test("booked screen: Checkout → 'Taking you to pay…' and Stripe's link; none → the plain sentence; paid → the row", async () => {
  const { Booked } = await import("../../app/my-bookings/_components/PackConfirm.tsx");
  const props = { email: "a•••@example.com", bookAgainUrl: "/x", clock: "started", insideCutoff: false, phone: "484-252-2523" };
  const v = V.toBooked(200, BOOKED);

  const go = renderToStaticMarkup(h(Booked, { ...props, v, machine: { kind: "checkout", url: CHECKOUT_URL, cents: 2000, videoUrl: VIDEO } }));
  assert.ok(textOf(go).includes("Ball machine $20.00, by card now"), textOf(go));
  assert.ok(textOf(go).includes("Taking you to pay $20.00 for the ball machine by card…"));
  assert.ok(hrefs(go).includes(CHECKOUT_URL));
  assert.ok(textOf(go).includes("Pay $20.00 for the ball machine"));
  assert.ok(textOf(go).includes("You're booked"));

  const none = textOf(renderToStaticMarkup(h(Booked, { ...props, v, machine: { kind: "none" } })));
  assert.ok(none.includes("No ball machine was free then; your lane is booked."), none);
  assert.ok(none.includes("You're booked"));
  assert.doesNotMatch(none, /How to use the ball machine|Pay \$/);

  const paid = renderToStaticMarkup(h(Booked, { ...props, v, machine: { kind: "paid", cents: 2000, videoUrl: VIDEO } }));
  assert.ok(textOf(paid).includes("Ball machine $20.00, paid"));
  assert.ok(hrefs(paid).includes(VIDEO));

  // No machine asked for: the booked screen is exactly what it was.
  assert.equal(
    renderToStaticMarkup(h(Booked, { ...props, v, machine: null })),
    renderToStaticMarkup(h(Booked, { ...props, v })),
  );
  assert.doesNotMatch(textOf(renderToStaticMarkup(h(Booked, { ...props, v }))), /ball machine/i);
});

test("My bookings ?bm=paid / ?bm=cancelled (Stripe's return): one sentence under the heading; anything else, none", async () => {
  const Page = (await import("../../app/my-bookings/page.tsx")).default;
  const render = async (sp) => textOf(renderToStaticMarkup(await Page({ searchParams: Promise.resolve(sp) })));
  // Signed out (no device cookie): the email form, with the note above it.
  assert.ok((await render({ bm: "paid" })).includes(C.BALL_MACHINE_COPY.returnedPaid));
  assert.ok((await render({ bm: "cancelled" })).includes(C.BALL_MACHINE_COPY.returnedCancelled));
  for (const sp of [{}, { bm: "1" }, { bm: ["paid", "paid"] }]) {
    const t = await render(sp);
    assert.doesNotMatch(t, /ball machine/i, JSON.stringify(sp));
  }
  // Signed in, the list: the note too.
  process.env.EXTON_RELAY_SECRET = "s".repeat(40);
  globalThis.__test = { cookies: { [S.DEVICE_COOKIE]: TOKEN }, headers: {} };
  stubFetch(() => ({ body: { club: { name: "Exton Sports Center", phone: "484-252-2523" }, email: "a•••@example.com", cutoffHours: 24, bookings: [], packs: [] } }));
  assert.ok((await render({ bm: "paid" })).includes(C.BALL_MACHINE_COPY.returnedPaid));
});

/* ── 8. source pins on the client component ─────────────────────────────── */

const CONFIRM = "app/my-bookings/_components/PackConfirm.tsx";

test("PackConfirm: Book sends ballMachine only on an offer, and leaves for Stripe only after a booking, by the checked URL", () => {
  const src = code(read(CONFIRM));
  assert.match(src, /\.\.\.\(ballMachine\?\.kind === "offer" \? \{ ballMachine: true \} : \{\}\)/);
  // The one navigation in the component: to the machine's Checkout, inside the success branch.
  const assigns = [...src.matchAll(/window\.location\.assign\(([^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(assigns, ["m.url"]);
  const success = src.indexOf("if (isBookSuccess(v)) {");
  const outcome = src.indexOf("const m = machineOutcome(ballMachine, v);");
  const go = src.indexOf('if (m?.kind === "checkout") window.location.assign(m.url);');
  const fail = src.indexOf('setPhase("idle");', success);
  assert.ok(success > 0 && success < outcome && outcome < go && go < fail, "the redirect is not inside the success branch");
  // The answer it reads is this site's allow-listed one.
  assert.match(src, /const v = fromSiteBook\(r\.status, r\.json\);/);
});

test("the pack page hands PackConfirm the machine from the parked wish and the quote, nothing else", () => {
  const src = code(read("app/my-bookings/pack/page.tsx"));
  // 2026-12-21, field packs: and never for the whole field (a hall has no ball machine).
  assert.match(src, /ballMachine=\{machineOffer\(sel\.ballMachine === true && !hallKey, view\.ballMachine\)\}/);
  assert.equal([...src.matchAll(/ballMachine/g)].length, 3);
});

/* ── 9. My bookings: a CARD booking with its machine on the same payment (2026-12-18, review) ──
   The platform's amountPaidCents includes the machine since the review (it is what the Cancel
   refunds), and ballMachineCents says how much of it was the machine. Before that, the row said
   "Paid $90.00", the confirm "We'll refund $90.00", and the refund was $110.00. */

const CARD_ROW = {
  seriesId: "5a6b7c8d-1111-4e2f-8a3b-4c5d6e7f8a9b",
  sport: "Cricket",
  whenText: "Sat, Dec 20, 2026, 6:00–7:00 PM",
  startsAt: "2026-12-20T23:00:00.000Z",
  cancelBy: "2026-12-19T23:00:00.000Z",
  cancelByText: "Fri 19 Dec, 6:00 PM",
  courts: ["CRICKET 1", "CRICKET 2"],
  amountPaidCents: 11000,
  status: "active",
  cancellable: true,
  blockedReason: null,
  refundedCents: null,
  paidWith: "card",
};
const CARD_LIST = { club: { name: "Exton Sports Center", phone: "484-252-2523" }, email: "a•••@example.com", cutoffHours: 24, bookings: [] };

test("toView: a card row's ballMachineCents comes through only as a real share of what was paid", () => {
  const one = (row) => V.toView({ ...CARD_LIST, bookings: [row] }).bookings[0];
  assert.equal(one({ ...CARD_ROW, ballMachineCents: 2000 }).ballMachineCents, 2000);
  // Absent: no key at all — every row without a machine is the object it was.
  assert.equal("ballMachineCents" in one(CARD_ROW), false);
  // Malformed, zero, the whole amount or more, or on a pack row: not shown; the row itself stands.
  for (const bad of ["2000", 20.5, -1, 0, 11000, 12000, null, true]) {
    const b = one({ ...CARD_ROW, ballMachineCents: bad });
    assert.ok(b, JSON.stringify(bad));
    assert.equal("ballMachineCents" in b, false, JSON.stringify(bad));
  }
  const pack = one({ ...CARD_ROW, paidWith: "pack", amountPaidCents: 0, credits: 1, packName: "Cricket 5-pack", creditsReturned: null, ballMachineCents: 2000 });
  assert.equal("ballMachineCents" in pack, false);
});

test("copy: Paid and the confirm name the machine, and agree with the refund; without one, word for word as before", () => {
  assert.equal(C.rowPaid(11000, 2000), "Paid $110.00 (lanes $90.00 + ball machine $20.00)");
  assert.equal(C.confirmText(11000, 2000), "Cancel this booking? We'll refund $110.00, the lanes and the ball machine, to the card you paid with.");
  assert.equal(C.rowPaid(9000), "Paid $90.00");
  assert.equal(C.rowPaid(9000, undefined), "Paid $90.00");
  assert.equal(C.confirmText(9000), "Cancel this booking? We'll refund $90.00 to the card you paid with.");
  // After the cancel: the refunded amount is the same figure the row and the confirm gave.
  assert.equal(C.rowCancelled(11000), "Cancelled · $110.00 refunded");
});

test("BookingRow: passes the row's ballMachineCents to Paid and to the confirm", () => {
  const src = code(read("app/my-bookings/_components/BookingRow.tsx"));
  assert.match(src, /rowPaid\(b\.amountPaidCents, b\.ballMachineCents\)/);
  assert.match(src, /confirmText\(b\.amountPaidCents, b\.ballMachineCents\)/);
});
