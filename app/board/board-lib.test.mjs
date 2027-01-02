/* What keeps CCCA's free girls' hour named, and nobody else's hour named, 2026-10-15.
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test on this one file; see package.json)

   This repo has no test runner and must not grow one for this: node_modules here is
   shared between checkouts. So this is node:test, run on the .ts sources directly —
   Node strips the types itself — with nothing installed and nothing compiled.

   Why it is committed rather than left in a session scratchpad: every invariant
   below passes `tsc` when broken. Generalise the "different sessions" rule in
   joinSessions and 9-10 silently becomes a "9 AM - 12 PM" CCCA block on /board and
   /calendar, the one hour the owner asked to see named. Drop `org === "ccca"` from
   sessionOf and a mislabelled block can print the free girls' label over somebody's
   own hire. Loosen the relay's allow-list and a name reaches a public page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync, statSync } from "node:fs";

/* The sources import the way the Next bundler resolves, not the way Node does:
   extensionless relative paths to .ts files ("../../lib/opening"), and
   "next/server", a package with no exports map. Retry just those two shapes. Must
   be registered before the sources load, so they are imported dynamically below. */
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(specifier)) throw err;
      return nextResolve(specifier + (/^\.{1,2}\//.test(specifier) ? ".ts" : ".js"), context);
    }
  },
});

const L = await import("./board-lib.ts");

const base = { date: "2026-10-24", courtId: "c1", kind: "booking" };
const who = "Chester County Cricket Academy";
const free = { ...base, from: 540, to: 600, org: "ccca", who, session: "free-girls-class" };
const junior = { ...base, from: 600, to: 720, org: "ccca", who, session: "junior-coaching" };

test("the label is the owner's exact words, in their case", () => {
  assert.equal(L.SESSION_TEXT["free-girls-class"], "Only Girls – Free Coaching");
});

test("sessionOf: the free word is accepted on an hour keyed to CCCA", () => {
  assert.equal(L.sessionOf(free), "free-girls-class");
});

test("sessionOf: the free word is refused without org 'ccca', whatever `who` says", () => {
  assert.equal(L.sessionOf({ ...free, org: undefined }), null);
  assert.equal(L.sessionOf({ ...free, org: "sera" }), null);
  // A holder string that reads like the label must not confer it either.
  assert.equal(L.sessionOf({ ...free, org: undefined, who: "Only Girls – Free Coaching" }), null);
});

test("sessionOf: the two older words pass as before, unknown words do not", () => {
  assert.equal(L.sessionOf(junior), "junior-coaching");
  assert.equal(L.sessionOf({ ...junior, session: "open-play" }), "open-play");
  assert.equal(L.sessionOf({ ...junior, session: "something-new" }), null);
  assert.equal(L.sessionOf({ ...junior, session: undefined }), null);
});

test("joinSessions keeps the free hour apart from CCCA's own hours, in either order", () => {
  const after = L.joinSessions([junior, free]);
  assert.deepEqual(after.map((b) => [b.from, b.to, b.session]), [
    [540, 600, "free-girls-class"],
    [600, 720, "junior-coaching"],
  ]);
  const before = { ...junior, from: 480, to: 540 };
  const lead = L.joinSessions([free, before]);
  assert.deepEqual(lead.map((b) => [b.from, b.to, b.session]), [
    [480, 540, "junior-coaching"],
    [540, 600, "free-girls-class"],
  ]);
});

test("joinSessions still joins a partner's junior coaching into its open play", () => {
  const p = { ...base, kind: "programme", org: "philadelphia-badminton", who: "Philadelphia Badminton" };
  const j = L.joinSessions([
    { ...p, from: 1050, to: 1170, session: "junior-coaching" },
    { ...p, from: 1170, to: 1290, session: "open-play" },
  ]);
  assert.equal(j.length, 1);
  assert.deepEqual([j[0].from, j[0].to, j[0].session], [1050, 1290, undefined]);
});

test("joinSessions never joins two members' back-to-back hours", () => {
  const a = { ...base, from: 600, to: 660, who: "A" };
  const b = { ...base, from: 660, to: 720, who: "B" };
  assert.equal(L.joinSessions([a, b]).length, 2);
});

test("boardLabel: the free hour prints the label, exact case", () => {
  assert.equal(L.boardLabel(free), "Only Girls – Free Coaching");
});

test("boardLabel: CCCA's regular hours still print CCCA", () => {
  assert.equal(L.boardLabel(junior), "CHESTER COUNTY CRICKET ACADEMY");
});

test("boardLabel: the free word without org 'ccca' falls back to the plain holder", () => {
  assert.equal(L.boardLabel({ ...free, org: undefined, who: "Rohitha K" }), "ROHITHA K");
  assert.equal(L.boardLabel({ ...free, org: undefined, who: undefined }), "PRIVATE");
});

test("holderLabel is unchanged for the free hour (reception reads it for the lockup)", () => {
  assert.equal(L.holderLabel(free), "CHESTER COUNTY CRICKET ACADEMY");
});

/* The public relay, against a stubbed upstream: no network. The allow-list is the
   guard for everything above it, since the site never reads a name. */
test("/api/court-slots passes only the fixed words and never forwards `who`", async (t) => {
  const upstream = {
    timeZone: "America/New_York",
    days: ["2026-10-24"],
    courts: [{ id: "c1", sport: "Cricket", sportId: "s", name: "CRICKET 1", label: "1" }],
    blocks: [
      { ...base, from: 540, to: 600, org: "ccca", who, session: "free-girls-class" },
      { ...base, from: 600, to: 720, org: "ccca", session: "junior-coaching" },
      // The label typed as text, and an unknown word: both dropped.
      { ...base, from: 720, to: 780, session: "Only Girls – Free Coaching" },
      { ...base, from: 780, to: 840, session: "vip" },
    ],
  };
  let asked = "";
  t.mock.method(globalThis, "fetch", async (url) => {
    asked = String(url);
    return { ok: true, json: async () => upstream };
  });

  const R = await import("../api/court-slots/route.ts");
  const res = await R.GET(new Request("https://extonsports.com/api/court-slots?days=7"));
  const body = await res.json();

  assert.match(asked, /[?&]sessions=1(&|$)/);
  assert.deepEqual(body.blocks.map((b) => b.session ?? null), ["free-girls-class", "junior-coaching", null, null]);
  assert.deepEqual(body.blocks.map((b) => b.org ?? null), ["ccca", "ccca", null, null]);
  assert.ok(body.blocks.every((b) => !("who" in b)), "who is never forwarded");
});

/* Throwball (2026-10-23): Reshma's team's Sunday 18:30-20:30 series, named on the public
   calendar at Aniket's request. A fixed key like the four partners: the feed's `org`
   names it, and the relay forwards that word and nothing else. */
test("Throwball is named from the key, as PHOENIX THROWBALL, and carries no session", () => {
  const tb = { ...base, kind: "programme", from: 1110, to: 1230, org: "throwball" };
  assert.equal(L.brandFor(tb), "throwball");
  assert.equal(L.holderLabel(tb), "PHOENIX THROWBALL");
  assert.equal(L.sessionOf(tb), null);
  // The fallback matcher, for a programme block from a feed without keys.
  assert.equal(L.brandFor({ ...base, kind: "programme", who: "Throwball" }), "throwball");
  // Never from a court booking's holder string: that is a person.
  assert.equal(L.brandFor({ ...base, kind: "booking", who: "Throwball" }), null);
});

test("an org this bundle does not know is treated as no org, never a blank holder", () => {
  // A TV on an older bundle when the platform adds a key: PRIVATE, not undefined.
  assert.equal(L.brandFor({ ...base, kind: "booking", org: "some-new-key" }), null);
  assert.equal(L.holderLabel({ ...base, kind: "booking", org: "some-new-key" }), "PRIVATE");
});

/* A booker's EMAIL ADDRESS (2026-11-15): the platform sends one, on a names screen, for a
   booker whose profile has no name. It prints as written, lower case; a name is still
   upper-cased; and an address is never a partner, here as on the platform. */
test("an address prints lower case, a name upper case, nothing at all PRIVATE", () => {
  assert.equal(L.holderLabel({ ...base, who: "Vikas.Reddy18@Gmail.com" }), "vikas.reddy18@gmail.com");
  assert.equal(L.holderLabel({ ...base, who: "  someone@example.org " }), "someone@example.org");
  assert.equal(L.holderLabel({ ...base, who: "Asha Rao" }), "ASHA RAO");
  assert.equal(L.holderLabel({ ...base }), "PRIVATE");
  assert.equal(L.holderLabel({ ...base, who: "   " }), "PRIVATE");
});

test("isAddress / asWritten: only an '@' turns the CSS upper-casing off", () => {
  assert.equal(L.isAddress("a@b.com"), true);
  for (const v of ["Asha Rao", "PRIVATE", "", null, undefined]) assert.equal(L.isAddress(v), false, String(v));
  assert.deepEqual(L.asWritten("vikas.reddy18@gmail.com"), { textTransform: "none" });
  assert.deepEqual(L.asWritten("ASHA RAO"), {});
  assert.deepEqual(L.asWritten(undefined), {});
});

test("an address made of a partner's words is still the person, never the partner", () => {
  for (const who of ["someone@squashtigers.com", "squad@club.com", "sera@example.com", "phila.badminton@x.com"]) {
    const b = { ...base, kind: "booking", who };
    assert.equal(L.brandFor(b), null, who);
    assert.equal(L.holderLabel(b), who, who);
  }
});

/* Every TV line that prints a holder keeps an address's case: the lockup and the
   COMING UP row (reception, badminton, cricket — SportBoard draws both through
   ReceptionBoard), and the vestibule's row. A line added without it shows an
   address in capitals; a source read is the cheapest check of all three. */
test("each TV holder line applies asWritten", () => {
  const rb = readFileSync(new URL("../reception/ReceptionBoard.tsx", import.meta.url), "utf8");
  assert.match(rb, /\.\.\.asWritten\(who\),\s*\.\.\.\(isAddress\(who\) \? ADDRESS_FIT : \{\}\)/);
  assert.match(rb, /const ADDRESS_FIT: CSSProperties = \{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 \}/);
  assert.match(rb, /\.\.\.asWritten\(e\.who\) \}\}>\{e\.who\}/);
  const vs = readFileSync(new URL("../vestibule/VestibuleScreen.tsx", import.meta.url), "utf8");
  assert.match(vs, /className=\{v\.rowHolder\} style=\{asWritten\(e\.who\)\}>\{e\.who\}/);
  const sb = readFileSync(new URL("../reception/SportBoard.tsx", import.meta.url), "utf8");
  assert.match(sb, /import \{[^}]*NowArea[^}]*ComingUp[^}]*\} from "\.\/ReceptionBoard"/);
});

test("/api/court-slots forwards 'throwball' and still drops an unknown org", async (t) => {
  const upstream = {
    timeZone: "America/New_York",
    days: ["2026-11-01"],
    courts: [{ id: "c1", sport: "Badminton", sportId: "s", name: "BADMINTON 1", label: "1" }],
    blocks: [
      { ...base, date: "2026-11-01", kind: "programme", from: 1110, to: 1230, org: "throwball", who: "Throwball" },
      { ...base, date: "2026-11-01", kind: "programme", from: 1230, to: 1290, org: "reshma" },
    ],
  };
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => upstream }));
  const R = await import("../api/court-slots/route.ts");
  const body = await (await R.GET(new Request("https://extonsports.com/api/court-slots?days=7"))).json();
  assert.deepEqual(body.blocks.map((b) => b.org ?? null), ["throwball", null]);
  assert.ok(body.blocks.every((b) => !("who" in b)), "who is never forwarded");
});

/* The public relay and the lights (2026-10-18, "Add there too"): only when asked. The
   schedule only at first; since 2026-10-21 the bridge's live state too ("show the real
   on/off state on the public page too"), cut to lib/public-lights.ts's allow-list. */
test("/api/court-slots forwards the lights only when asked: the schedule and the live state", async (t) => {
  const grid = { timeZone: "America/New_York", days: ["2026-10-18"], courts: [], blocks: [] };
  const lightsUp = {
    sports: ["badminton"],
    now: "2026-10-18T14:00:00.000Z",
    windows: [{ zone: "badminton", on_at: "2026-10-18T19:45:00.000Z", off_at: "2026-10-18T22:15:00.000Z", extra: 1 }],
    bridge: { reported_at: "2026-10-18T13:59:50.000Z", zones: [{ zone: "badminton", on: true, override: { on: true, until: "2026-10-18T20:00:00Z" } }] },
  };
  let upstream = { ...grid, lights: lightsUp };
  const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    asked.push(String(url));
    return { ok: true, json: async () => upstream };
  });
  const R = await import("../api/court-slots/route.ts");

  // Unasked (/calendar, /board): not requested upstream, not forwarded even if sent.
  const plain = await (await R.GET(new Request("https://extonsports.com/api/court-slots?days=7"))).json();
  assert.doesNotMatch(asked.at(-1), /lights=1/);
  assert.equal("lights" in plain, false);

  // Asked: requested upstream; the windows and the live state, each cut to its fields.
  const withL = await (await R.GET(new Request("https://extonsports.com/api/court-slots?lights=1"))).json();
  assert.match(asked.at(-1), /[?&]lights=1(&|$)/);
  assert.deepEqual(withL.lights, {
    sports: ["badminton"],
    now: "2026-10-18T14:00:00.000Z",
    windows: [{ zone: "badminton", on_at: "2026-10-18T19:45:00.000Z", off_at: "2026-10-18T22:15:00.000Z" }],
    bridge: {
      reported_at: "2026-10-18T13:59:50.000Z",
      zones: [{ zone: "badminton", on: true, override: { on: true, until: "2026-10-18T20:00:00Z" } }],
    },
  });

  // ⛔ One unreadable window withholds them all; no lights upstream means none here.
  upstream = { ...grid, lights: { ...lightsUp, windows: [...lightsUp.windows, { zone: "badminton", on_at: "soon", off_at: "later" }] } };
  assert.equal("lights" in (await (await R.GET(new Request("https://extonsports.com/api/court-slots?lights=1"))).json()), false);
  upstream = grid;
  assert.equal("lights" in (await (await R.GET(new Request("https://extonsports.com/api/court-slots?lights=1"))).json()), false);
});

/* UP NEXT on the reception screen (2026-10-16): what moves up out of the list when
   no court in a sport is in use. Wrong in either direction is visible from the desk:
   a booking shown twice (big AND first in AFTER THAT), or a simultaneous one left
   under AFTER THAT as if it started later. */
test("splitUpNext: nothing on court — the earliest start moves up, the rest follow", () => {
  const a = { date: "2026-10-16", from: 1020, to: 1080, who: "A" };
  const b = { date: "2026-10-16", from: 1260, to: 1320, who: "B" };
  const c = { date: "2026-10-17", from: 540, to: 660, who: "C" };
  const { upNext, rest } = L.splitUpNext([], [a, b, c], 2);
  assert.deepEqual(upNext.map((e) => e.who), ["A"]);
  assert.deepEqual(rest.map((e) => e.who), ["B", "C"]);
});

test("splitUpNext: two starting together both move up; a third stays first in the list", () => {
  const at5 = (who) => ({ date: "2026-10-16", from: 1020, to: 1080, who });
  const later = { date: "2026-10-16", from: 1080, to: 1200, who: "D" };
  const two = L.splitUpNext([], [at5("A"), at5("B"), later], 2);
  assert.deepEqual(two.upNext.map((e) => e.who), ["A", "B"]);
  assert.deepEqual(two.rest.map((e) => e.who), ["D"]);
  const three = L.splitUpNext([], [at5("A"), at5("B"), at5("C"), later], 2);
  assert.deepEqual(three.upNext.map((e) => e.who), ["A", "B"]);
  assert.deepEqual(three.rest.map((e) => e.who), ["C", "D"]);
});

test("splitUpNext: the earliest by date then time, even if the input is not sorted", () => {
  const tomorrow = { date: "2026-10-17", from: 420, to: 480, who: "T" };
  const tonight = { date: "2026-10-16", from: 1260, to: 1320, who: "N" };
  const { upNext, rest } = L.splitUpNext([], [tomorrow, tonight], 2);
  assert.deepEqual(upNext.map((e) => e.who), ["N"]);
  assert.deepEqual(rest.map((e) => e.who), ["T"]);
});

test("splitUpNext: someone on court, or nothing ahead — no UP NEXT, list untouched", () => {
  const a = { date: "2026-10-16", from: 1020, to: 1080, who: "A" };
  const live = L.splitUpNext([{ who: "on court" }], [a], 2);
  assert.deepEqual(live.upNext, []);
  assert.deepEqual(live.rest, [a]);
  const empty = L.splitUpNext([], [], 2);
  assert.deepEqual(empty, { upNext: [], rest: [] });
});

/* /board's rows (2026-10-16): the middle column is ON NOW or UP NEXT, the last is
   the booking after it. Wrong here is a vestibule screen that says a court is in
   use when it is not, or skips a booking between two columns. */
test("courtRow: someone on court — ON NOW, then the next booking", () => {
  const court = { id: "c1", sport: "Badminton", sportId: "s", name: "BADMINTON 1", label: "1" };
  const b = (date, from, to, who) => ({ date, courtId: "c1", from, to, kind: "booking", who });
  const blocks = [b("2026-10-16", 600, 720, "A"), b("2026-10-16", 1020, 1080, "B"), b("2026-10-17", 540, 600, "C")];
  const r = L.courtRow(court, blocks, "2026-10-16", "2026-10-17", 660);
  assert.equal(r.first.who, "A");
  assert.equal(r.firstIsNow, true);
  assert.equal(r.then.who, "B");
  assert.equal(r.thenIsTomorrow, false);
});

test("courtRow: court free — UP NEXT is the first booking ahead, AFTER THAT the one after", () => {
  const court = { id: "c1", sport: "Squash", sportId: "s", name: "SQUASH 1", label: "1" };
  const b = (date, from, to, who) => ({ date, courtId: "c1", from, to, kind: "booking", who });
  // Unsorted on purpose, with one already over and one beyond tomorrow.
  const blocks = [b("2026-10-17", 600, 660, "T2"), b("2026-10-16", 480, 540, "OVER"), b("2026-10-18", 540, 600, "LATER"), b("2026-10-17", 540, 600, "T1")];
  const r = L.courtRow(court, blocks, "2026-10-16", "2026-10-17", 690);
  assert.equal(r.first.who, "T1");
  assert.equal(r.firstIsNow, false);
  assert.equal(r.firstIsTomorrow, true);
  assert.equal(r.then.who, "T2");
  assert.equal(r.thenIsTomorrow, true);
});

test("courtRow: a booking starting this minute is ON NOW; nothing in the window is OPEN", () => {
  const court = { id: "c1", sport: "Cricket", sportId: "s", name: "CRICKET 1", label: "1" };
  const starts = { date: "2026-10-16", courtId: "c1", from: 1020, to: 1080, kind: "booking", who: "S" };
  const r = L.courtRow(court, [starts], "2026-10-16", "2026-10-17", 1020);
  assert.equal(r.firstIsNow, true);
  assert.equal(r.first.who, "S");
  assert.equal(r.then, null);
  const empty = L.courtRow(court, [], "2026-10-16", "2026-10-17", 1020);
  assert.equal(empty.first, null);
  assert.equal(empty.then, null);
  // No tomorrow in the payload's day list: only today counts.
  const t = { date: "2026-10-17", courtId: "c1", from: 540, to: 600, kind: "booking", who: "T" };
  assert.equal(L.courtRow(court, [t], "2026-10-16", undefined, 1200).first, null);
});

/* The lights chip on the reception screen (2026-10-18): which of the four states a
   sport's title shows. Wrong here is a lobby screen saying LIGHTS ON over a dark
   court, or a countdown to the end of a window that does not end. */
const T0 = Date.parse("2026-10-18T22:00:00.000Z");
const MIN = 60_000;
const iso = (ms) => new Date(ms).toISOString();
const win = (zone, on, off) => ({ zone, on_at: iso(T0 + on * MIN), off_at: iso(T0 + off * MIN) });
const lights = (windows, bridge = null, sports = ["badminton"]) => ({ sports, now: iso(T0), windows, bridge });
const report = (zones, ageMin = 0.5) => ({ reported_at: iso(T0 - ageMin * MIN), zones });
const zoneOn = (on, override = null) => ({ zone: "badminton", on, override });

test("lightChip: nothing without `lights`, or for a sport whose lights are not automated", () => {
  assert.equal(L.lightChip("Badminton", undefined, T0), null);
  assert.equal(L.lightChip("Squash", lights([win("squash", -10, 60)]), T0), null);
  assert.equal(L.lightChip("Cricket", lights([]), T0), null);
});

test("lightChip: always shown for an automated sport, LIGHTS OFF when nothing is near", () => {
  assert.deepEqual(L.lightChip("Badminton", lights([]), T0), { kind: "off" });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 31, 90)]), T0), { kind: "off" });
});

test("lightsSoon: the chip glows for the last 10 minutes before the lights come on, and never otherwise (2026-12-30)", () => {
  const at = (onIn) => L.lightsSoon(L.lightChip("Badminton", lights([win("badminton", onIn, 90)]), T0));
  assert.equal(at(30), false);
  assert.equal(at(10 + 1 / 60), false, "10:01 to go still reads 11 MIN");
  assert.equal(at(10), true);
  assert.equal(at(0.1), true);
  for (const c of [{ kind: "on" }, { kind: "off" }, { kind: "offIn", min: 5 }]) assert.equal(L.lightsSoon(c), false, c.kind);
  // Only opacity animates, with no var() in the keyframes (the VIZIO browsers).
  const css = readFileSync(new URL("../reception/lights.module.css", import.meta.url), "utf8");
  assert.match(css, /@keyframes lights-soon \{\s*from \{ opacity: [\d.]+; \}\s*to \{ opacity: 1; \}\s*\}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("lightChip: the calendar alone — on, then the last 15 minutes count down, rounded up", () => {
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 16)]), T0), { kind: "on" });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 15)]), T0), { kind: "offIn", min: 15 });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 7.5)]), T0), { kind: "offIn", min: 8 });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 0.1)]), T0), { kind: "offIn", min: 1 });
  // off_at is exclusive: at the instant it ends the window is over.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 0)]), T0), { kind: "off" });
});

test("lightChip: the calendar alone — LIGHTS ON IN n MIN inside half an hour, rounded up", () => {
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 30, 90)]), T0), { kind: "onIn", min: 30 });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 11 + 10 / 60, 90)]), T0), { kind: "onIn", min: 12 });
  // The earliest window ahead, whatever order the feed sends them in.
  const two = lights([win("badminton", 200, 260), win("badminton", 20, 80)]);
  assert.deepEqual(L.lightChip("Badminton", two, T0), { kind: "onIn", min: 20 });
});

test("lightChip: another zone's windows never light this one; the sport name is matched in any case", () => {
  assert.deepEqual(L.lightChip("Badminton", lights([win("squash", -10, 60)], null, ["badminton", "squash"]), T0), { kind: "off" });
  assert.deepEqual(L.lightChip("BADMINTON", lights([win("badminton", -10, 60)]), T0), { kind: "on" });
});

test("lightChip: overlapping windows that arrive unmerged do not count down to the first one's end", () => {
  const l = lights([win("badminton", -60, 10), win("badminton", 5, 120)]);
  assert.deepEqual(L.lightChip("Badminton", l, T0), { kind: "on" });
  const touching = lights([win("badminton", -60, 10), win("badminton", 10, 120)]);
  assert.deepEqual(L.lightChip("Badminton", touching, T0), { kind: "on" });
});

test("lightChip: a fresh report's belief beats the calendar, both ways", () => {
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 60)], report([zoneOn(false)])), T0), { kind: "off" });
  assert.deepEqual(L.lightChip("Badminton", lights([], report([zoneOn(true)])), T0), { kind: "on" });
  // Believed off, with a window opening soon: still says when they come on.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 20, 90)], report([zoneOn(false)])), T0), { kind: "onIn", min: 20 });
  // Believed on inside a window that is ending: the countdown still shows.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 9)], report([zoneOn(true)])), T0), { kind: "offIn", min: 9 });
});

test("lightChip: a report with no belief (null), or no entry for the zone, leaves it to the calendar", () => {
  const sched = [win("badminton", -30, 60)];
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([zoneOn(null)])), T0), { kind: "on" });
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([])), T0), { kind: "on" });
});

test("lightChip: a stale report (over 3 min) is ignored; exactly 3 min is still fresh", () => {
  const sched = [win("badminton", -30, 60)];
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([zoneOn(false)], 3.01)), T0), { kind: "on" });
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([zoneOn(false)], 3)), T0), { kind: "off" });
});

test("lightChip: for 2 minutes after a window opens or closes, the calendar beats the report", () => {
  // Opened 1 min ago; the newest report still says off.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -1, 60)], report([zoneOn(false)])), T0), { kind: "on" });
  // Closed 1 min ago; the newest report still says on.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -60, -1)], report([zoneOn(true)])), T0), { kind: "off" });
  // Past the 2 minutes, the report decides again.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -2.5, 60)], report([zoneOn(false)])), T0), { kind: "off" });
});

/* 2026-10-18 review: the 2-minute rule counts on the TV's clock, so a poll that
   failed or ran slow near a transition left the TV holding a report from BEFORE it,
   still fresh after the 2 minutes ran out — and the chip flashed the old state. */
test("lightChip: a report stamped too soon after a transition to have seen it is ignored", () => {
  // Opened 2.5 min ago; the newest report was made 10 s BEFORE it opened.
  const early = 2.5 + 10 / 60;
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -2.5, 60)], report([zoneOn(false)], early)), T0), { kind: "on" });
  // Closed 2.5 min ago; the newest report was made 10 s before it closed.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -60, -2.5)], report([zoneOn(true)], early)), T0), { kind: "off" });
  // Made 30 s after the opening: still inside the bridge's 45 s to act, still ignored.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -2.5, 60)], report([zoneOn(false)], 2)), T0), { kind: "on" });
  // Made exactly 45 s after it: the bridge has had its pass, so the report decides.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -2.5, 60)], report([zoneOn(false)], 1.75)), T0), { kind: "off" });
  // A transition still ahead is not one a report could have missed.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", -30, 20)], report([zoneOn(false)], 2.9)), T0), { kind: "off" });
});

test("lightChip: a live override on a fresh report decides, on or off, with no countdown", () => {
  const until = iso(T0 + 120 * MIN);
  // Forced off inside a window that is about to end: LIGHTS OFF, not a countdown.
  const ending = [win("badminton", -30, 5)];
  assert.deepEqual(L.lightChip("Badminton", lights(ending, report([zoneOn(null, { on: false, until })])), T0), { kind: "off" });
  assert.deepEqual(L.lightChip("Badminton", lights(ending, report([zoneOn(false, { on: false, until })])), T0), { kind: "off" });
  // Forced on inside the same window: LIGHTS ON, not LIGHTS OFF IN 5 MIN.
  assert.deepEqual(L.lightChip("Badminton", lights(ending, report([zoneOn(true, { on: true, until })])), T0), { kind: "on" });
  // Forced on with nothing booked, and with a window about to open.
  assert.deepEqual(L.lightChip("Badminton", lights([], report([zoneOn(null, { on: true, until })])), T0), { kind: "on" });
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 5, 60)], report([zoneOn(true, { on: true, until })])), T0), { kind: "on" });
});

/* 2026-10-18 review: an override the bridge has not managed to send is a staff
   wish, not the state of the room. The report's own belief wins when they differ. */
test("lightChip: an override the report's belief contradicts gives way to the belief, still with no countdown", () => {
  const until = iso(T0 + 120 * MIN);
  const ending = [win("badminton", -30, 5)];
  // Forced off, but the bridge last sent ON: LIGHTS ON (not a countdown either).
  assert.deepEqual(L.lightChip("Badminton", lights(ending, report([zoneOn(true, { on: false, until })])), T0), { kind: "on" });
  // Forced on with nothing booked, but the bridge last sent OFF: LIGHTS OFF.
  assert.deepEqual(L.lightChip("Badminton", lights([], report([zoneOn(false, { on: true, until })])), T0), { kind: "off" });
  // Forced on, last sent OFF, a window opening soon: still the belief, not ON IN n MIN.
  assert.deepEqual(L.lightChip("Badminton", lights([win("badminton", 5, 60)], report([zoneOn(false, { on: true, until })])), T0), { kind: "off" });
});

test("lightChip: an override is ignored when it has run out, or when the report is stale", () => {
  const sched = [win("badminton", -30, 60)];
  const past = { on: false, until: iso(T0 - 10 * MIN) };
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([zoneOn(true, past)])), T0), { kind: "on" });
  const live = { on: false, until: iso(T0 + 60 * MIN) };
  assert.deepEqual(L.lightChip("Badminton", lights(sched, report([zoneOn(false, live)], 5)), T0), { kind: "on" });
});

test("lightChip: for 2 minutes after an override runs out, the calendar beats the report", () => {
  // Forced on until a minute ago, nothing booked; the newest report still believes on.
  const justEnded = { on: true, until: iso(T0 - 1 * MIN) };
  assert.deepEqual(L.lightChip("Badminton", lights([], report([zoneOn(true, justEnded)])), T0), { kind: "off" });
});

test("lightChip: malformed `lights` never throws", () => {
  const bad = [
    { sports: "badminton" },
    { sports: ["badminton"], windows: "x", bridge: { reported_at: "nope", zones: "x" } },
    { sports: ["badminton", 7], windows: [null, { zone: "badminton", on_at: "x", off_at: "y" }], bridge: { reported_at: iso(T0), zones: [null, { zone: 3 }] } },
    { sports: ["badminton"], windows: [win("badminton", 10, -10)], bridge: { reported_at: iso(T0), zones: [zoneOn(true, { on: "yes", until: iso(T0 + MIN) })] } },
  ];
  assert.equal(L.lightChip("Badminton", bad[0], T0), null);
  assert.deepEqual(L.lightChip("Badminton", bad[1], T0), { kind: "off" });
  assert.deepEqual(L.lightChip("Badminton", bad[2], T0), { kind: "off" });
  // A non-boolean override is no override; the belief stands.
  assert.deepEqual(L.lightChip("Badminton", bad[3], T0), { kind: "on" });
});

/* The public page draws no chip because its feed never carries `lights` (2026-10-18):
   the windows and the bridge's report are TV-only, behind the board token. If the
   relay ever forwards the upstream wholesale, that stops being true silently. */
test("/api/court-slots never forwards `lights`", async (t) => {
  const upstream = {
    timeZone: "America/New_York",
    days: ["2026-10-18"],
    courts: [{ id: "c1", sport: "Badminton", sportId: "s", name: "BADMINTON 1", label: "1" }],
    blocks: [],
    lights: lights([win("badminton", -10, 60)], report([zoneOn(true)])),
  };
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => upstream }));
  const R = await import("../api/court-slots/route.ts");
  const body = await (await R.GET(new Request("https://extonsports.com/api/court-slots"))).json();
  assert.equal(body.courts.length, 1);
  assert.ok(!("lights" in body), "lights is never forwarded");
});

/* ── OFF COURT (2026-10-25) ───────────────────────────────────────────────────
   Aniket: "start nudging 10 mins before the booking ends — OFF COURT in x minutes — and
   count down using seconds the last 3 minutes or so", because a group that overruns
   keeps the next one off the court. The three cases the brief named, then the edges
   that decide between them, then the second-by-second face. Today is Sun 25 Oct 2026. */
const DAY = "2026-10-25";
const hire = (courtId, from, to, extra = {}) => ({ date: DAY, courtId, kind: "booking", from, to, ...extra });
const nudgesAt = (blocks, nowMin) => L.courtNudges(blocks, DAY, nowMin).map((n) => [n.courtId, n.kind, n.end, n.nextAt ?? null]);

test("OFF COURT case 1 — another party next: OFF COURT, with the next group's start", () => {
  const blocks = [hire("b2", 1020, 1080), hire("b2", 1080, 1140)]; // two strangers, 5–6 and 6–7
  assert.deepEqual(nudgesAt(blocks, 1072), [["b2", "next", 1080, 1080]]);
});

test("OFF COURT case 2 — the same party carries on: nothing at all", () => {
  // A keyed screen: the same holder either side (the platform would normally have made it one block).
  assert.deepEqual(nudgesAt([hire("b2", 1020, 1080, { who: "Asha Rao" }), hire("b2", 1080, 1140, { who: "Asha Rao" })], 1075), []);
  // PBA's junior coaching into its open play: the same partner either side.
  const pba = { kind: "programme", org: "philadelphia-badminton", who: "Philadelphia Badminton" };
  assert.deepEqual(nudgesAt([hire("b1", 1050, 1170, { ...pba, session: "junior-coaching" }), hire("b1", 1170, 1290, { ...pba, session: "open-play" })], 1165), []);
  // CCCA's lane hire, then CCCA's own event: a kind change, the same partner.
  assert.deepEqual(nudgesAt([hire("c1", 1020, 1080, { org: "ccca" }), hire("c1", 1080, 1200, { kind: "programme", org: "ccca" })], 1075), []);
  // The public feed has no names: the platform's `continues` says so instead.
  assert.deepEqual(nudgesAt([hire("b2", 1020, 1080, { continues: true }), hire("b2", 1080, 1140)], 1075), []);
});

test("OFF COURT case 3 — the court is free after: the softer line, for a court hire only", () => {
  assert.deepEqual(nudgesAt([hire("b3", 1020, 1080)], 1072), [["b3", "free", 1080, null]]);
  // A partner's session ending onto a free court gets nothing: its coach runs its clock.
  assert.deepEqual(nudgesAt([hire("b3", 1020, 1080, { kind: "programme", org: "philadelphia-badminton" })], 1072), []);
  assert.deepEqual(nudgesAt([hire("c2", 1020, 1080, { org: "ccca" })], 1072), []);
});

test("OFF COURT: two strangers are never one party; a partner and a member are never one", () => {
  assert.equal(L.sameParty(hire("b2", 0, 60), hire("b2", 60, 120)), false); // no names on either side
  assert.equal(L.sameParty(hire("b2", 0, 60, { who: "Asha Rao" }), hire("b2", 60, 120, { who: "Vikram Shah" })), false);
  assert.equal(L.sameParty(hire("b2", 0, 60, { org: "ccca" }), hire("b2", 60, 120, { who: "Chester County Cricket Academy" })), false);
  assert.equal(L.sameParty(hire("b2", 0, 60, { org: "ccca" }), hire("b2", 60, 120, { org: "philadelphia-badminton" })), false);
});

test("OFF COURT: 'next' means starting inside 30 minutes of the end — on the TRUE times", () => {
  // Next booking half an hour after: the court can be sold in between, so it is free after.
  assert.deepEqual(nudgesAt([hire("b2", 1020, 1080), hire("b2", 1110, 1170)], 1072), [["b2", "free", 1080, null]]);
  // Throwball 18:15–19:45 (the grid's 18:00–20:00) and a booking at 8: a 15-minute gap is "next",
  // and the countdown runs to 7:45, not 8.
  const tb = { kind: "programme", org: "throwball", exactFrom: 1095, exactTo: 1185 };
  assert.deepEqual(nudgesAt([hire("b1", 1080, 1200, tb), hire("b1", 1200, 1260)], 1180), [["b1", "next", 1185, 1200]]);
  // And the next group is announced at 6:15, the true start, not 6.
  assert.deepEqual(nudgesAt([hire("b1", 1020, 1080), hire("b1", 1080, 1200, tb)], 1075), [["b1", "next", 1080, 1095]]);
});

test("OFF COURT: the window — a little before ten minutes out, to the end, TIME UP held five minutes when someone is next", () => {
  const strangers = [hire("b2", 1020, 1080), hire("b2", 1080, 1140)];
  assert.deepEqual(nudgesAt(strangers, 1069), []); // eleven minutes out
  assert.equal(nudgesAt(strangers, 1069.75).length, 1); // asked early; nudgeFace decides the second
  assert.equal(nudgesAt(strangers, 1080).length, 1); // the end: TIME UP
  assert.equal(nudgesAt(strangers, 1084.9).length, 1);
  assert.deepEqual(nudgesAt(strangers, 1085), []); // the five-minute hold is over
  // Free after: nothing once it has ended, no TIME UP.
  assert.deepEqual(nudgesAt([hire("b3", 1020, 1080)], 1080), []);
  // Nothing counts down to the end of a booking that has not started.
  assert.deepEqual(nudgesAt([hire("b3", 1075, 1080)], 1072), []);
});

test("OFF COURT: per court — the next party on court 2 does not nudge court 1 or 3", () => {
  const blocks = [hire("b1", 1020, 1080), hire("b2", 1020, 1080), hire("b3", 1020, 1080), hire("b2", 1080, 1140)];
  assert.deepEqual(nudgesAt(blocks, 1072).sort(), [["b1", "free", 1080, null], ["b2", "next", 1080, 1080], ["b3", "free", 1080, null]]);
});

test("OFF COURT: across midnight — a stranger at 12 AM is next; the same holder carrying on is not", () => {
  const late = hire("b2", 1380, 1440);
  const early = { date: "2026-10-26", courtId: "b2", kind: "booking", from: 0, to: 60 };
  assert.deepEqual(nudgesAt([late, early], 1435), [["b2", "next", 1440, 1440]]);
  assert.deepEqual(nudgesAt([{ ...late, continues: true }, early], 1435), []);
});

test("bandKey: PRIVATE is everybody without a name — each unnamed run is its own row", () => {
  // Two strangers, different hours: never one row (they were sliced into three, 2026-10-25).
  assert.notEqual(L.bandKey(hire("s2", 1020, 1080)), L.bandKey(hire("s4", 1050, 1110)));
  // Two strangers back to back on one court: never stitched into one 5–7 row.
  assert.notEqual(L.bandKey(hire("s1", 1020, 1080)), L.bandKey(hire("s1", 1080, 1140)));
  // The very same hours on two courts still share a row, as before.
  assert.equal(L.bandKey(hire("s1", 1020, 1080)), L.bandKey(hire("s2", 1020, 1080)));
  // A named holder and a partner are keyed as they always were: holder and session only.
  assert.equal(L.bandKey(hire("s1", 1020, 1080, { who: "Asha Rao" })), L.bandKey(hire("s2", 1050, 1110, { who: "Asha Rao" })));
  const pba = { kind: "programme", org: "philadelphia-badminton", session: "junior-coaching" };
  assert.equal(L.bandKey(hire("b1", 960, 1080, pba)), L.bandKey(hire("b2", 960, 1020, pba)));
  assert.notEqual(L.bandKey(hire("b1", 960, 1080, pba)), L.bandKey(hire("b1", 1080, 1200, { ...pba, session: "open-play" })));
});

test("nudgeFace: OFF COURT IN n MIN, rounded up, from ten minutes; m:ss from three; then TIME UP", () => {
  const S = 1000, M = 60_000;
  assert.deepEqual(L.nudgeFace("next", 10 * M + 1), { kind: "none" });
  assert.deepEqual(L.nudgeFace("next", 10 * M), { kind: "offIn", min: 10 });
  assert.deepEqual(L.nudgeFace("next", 3 * M + 1), { kind: "offIn", min: 4 });
  assert.deepEqual(L.nudgeFace("next", 3 * M), { kind: "offSec", clock: "3:00" });
  assert.deepEqual(L.nudgeFace("next", 179 * S + 1), { kind: "offSec", clock: "3:00" });
  assert.deepEqual(L.nudgeFace("next", 179 * S), { kind: "offSec", clock: "2:59" });
  assert.deepEqual(L.nudgeFace("next", 61 * S), { kind: "offSec", clock: "1:01" });
  assert.deepEqual(L.nudgeFace("next", 1), { kind: "offSec", clock: "0:01" });
  assert.deepEqual(L.nudgeFace("next", 0), { kind: "timeUp" });
  assert.deepEqual(L.nudgeFace("next", -90 * S), { kind: "timeUp" });
});

test("nudgeFace: the free court counts minutes only, and simply stops at the end", () => {
  const M = 60_000;
  assert.deepEqual(L.nudgeFace("free", 10 * M + 1), { kind: "none" });
  assert.deepEqual(L.nudgeFace("free", 7 * M), { kind: "endsIn", min: 7 });
  assert.deepEqual(L.nudgeFace("free", 2 * M + 30_000), { kind: "endsIn", min: 3 });
  assert.deepEqual(L.nudgeFace("free", 1), { kind: "endsIn", min: 1 });
  assert.deepEqual(L.nudgeFace("free", 0), { kind: "none" });
});

test("clubInstant: a minute of today on the TV's clock, seconds included", () => {
  const now = Date.parse("2026-10-25T21:52:30.250Z"); // 5:52:30.25 PM EDT = minute 1072
  assert.equal(L.clubInstant(1080, now), Date.parse("2026-10-25T22:00:00Z"));
  assert.equal(L.clubInstant(1072, now), Date.parse("2026-10-25T21:52:00Z"));
});

test("/api/court-slots asks for the edges and forwards them only when they are sane", async (t) => {
  const upstream = {
    timeZone: "America/New_York",
    days: [DAY],
    courts: [{ id: "c1", sport: "Badminton", sportId: "s", name: "BADMINTON 1", label: "1" }],
    blocks: [
      { ...hire("c1", 1080, 1200), kind: "programme", org: "throwball", exactFrom: 1095, exactTo: 1185, continues: true },
      // Outside the block's own first or last half hour, or not a number: dropped.
      { ...hire("c1", 1200, 1260), exactFrom: 1300, exactTo: "1250", continues: "yes" },
    ],
  };
  let asked = "";
  t.mock.method(globalThis, "fetch", async (url) => {
    asked = String(url);
    return { ok: true, json: async () => upstream };
  });
  const R = await import("../api/court-slots/route.ts");
  const body = await (await R.GET(new Request("https://extonsports.com/api/court-slots?lights=1"))).json();
  assert.match(asked, /[?&]edges=1(&|$)/);
  assert.deepEqual(
    body.blocks.map((b) => [b.exactFrom ?? null, b.exactTo ?? null, b.continues ?? null]),
    [[1095, 1185, true], [null, null, null]],
  );
});

test("makeTicker({ align }): ticks on the wall clock's boundaries, not the page load's", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 1_000_345 });
  const { makeTicker } = await import("../components/ticker.ts");
  const ticker = makeTicker(1000, { align: true });
  const seen = [];
  const off = ticker.subscribe(() => seen.push(ticker.get()));
  /* Node's mock clock reads the END of each tick() inside a callback, so step to the
     exact instants: nothing until 5 ms past the next whole second (ALIGN_SLACK_MS),
     then every whole second after it — not every 1000 ms from 1_000_345. */
  t.mock.timers.tick(659);
  assert.deepEqual(seen, []);
  t.mock.timers.tick(1);
  t.mock.timers.tick(999);
  assert.deepEqual(seen, [1_001_005]);
  t.mock.timers.tick(1);
  assert.deepEqual(seen, [1_001_005, 1_002_005]);
  off();
  t.mock.timers.tick(5000);
  assert.equal(seen.length, 2, "nothing after the last subscriber leaves");
});

/* The frozen-clock guards, 2026-11-19 (reception + vestibule TVs, see ticker.ts). Each of
   these fails on the ticker as it was before that day. Node has no reportError, so the
   tests lend it one: it is where a subscriber's throw now goes instead of up the chain.
   Time is stepped a millisecond at a time because the mock clock reads the END of a
   tick() inside its callbacks (see above), and these care about exact instants. */
function lendReportError(t) {
  const reported = [];
  globalThis.reportError = (e) => reported.push(e);
  t.after(() => { delete globalThis.reportError; });
  return reported;
}
const stepTo = (t, until) => { while (Date.now() < until) t.mock.timers.tick(1); };

test("makeTicker({ align }): a subscriber that throws once does not stop the clock", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 2_000_000 });
  const reported = lendReportError(t);
  const { makeTicker } = await import("../components/ticker.ts");
  const ticker = makeTicker(1000, { align: true });
  let thrown = false;
  const seen = [];
  const offBad = ticker.subscribe(() => {
    if (!thrown) { thrown = true; throw new Error("Maximum update depth exceeded"); }
  });
  const off = ticker.subscribe(() => seen.push(ticker.get()));
  stepTo(t, 2_005_500);
  // Before 19 Nov: [] and nothing after — the throw came first and the chain was gone.
  assert.deepEqual(seen, [2_001_005, 2_002_005, 2_003_005, 2_004_005, 2_005_005]);
  assert.equal(reported.length, 1, "the throw is reported, not swallowed");
  assert.match(String(reported[0]?.message), /Maximum update depth/);
  offBad();
  off();
  const at = ticker.get();
  stepTo(t, 2_020_000);
  /* `seen` alone cannot catch a timer left running (it would fire into an empty set),
     but every tick writes the snapshot, so a leaked guard or chain would move it. */
  assert.equal(ticker.get(), at, "nothing ticks after the last subscriber leaves, guard included");
  assert.equal(seen.length, 5);
  const off2 = ticker.subscribe(() => seen.push(ticker.get()));
  stepTo(t, 2_021_500);
  assert.deepEqual(seen.slice(5), [2_021_005], "and it starts again for the next one");
  off2();
});

test("makeTicker({ align }): the guard brings back a chain that was lost", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 3_000_000 });
  lendReportError(t);
  const { makeTicker } = await import("../components/ticker.ts");
  /* Lose the chain the way nothing in the code can any more, so only the guard can
     bring it back: swallow the one timeout that would have carried it on. */
  const mocked = globalThis.setTimeout;
  let drop = false;
  globalThis.setTimeout = (fn, ms, ...rest) => mocked(drop ? () => {} : fn, ms, ...rest);
  t.after(() => { globalThis.setTimeout = mocked; });
  const ticker = makeTicker(1000, { align: true });
  const seen = [];
  const off = ticker.subscribe(() => seen.push(ticker.get()));
  stepTo(t, 3_001_500);
  drop = true;
  stepTo(t, 3_002_500); // the 3_002_005 tick still fires; the one it aims is swallowed
  drop = false;
  stepTo(t, 3_009_999);
  assert.deepEqual(seen, [3_001_005, 3_002_005], "lost: no ticks while the guard waits");
  /* The guard looks every 5 s from the subscribe (3_005_000, 3_010_000, …) and acts once
     the last tick is more than 1 s + 5 s old: at 3_010_000, it is 7_995 ms. */
  stepTo(t, 3_012_500);
  assert.deepEqual(seen, [3_001_005, 3_002_005, 3_010_000, 3_011_005, 3_012_005],
    "back, and on the whole seconds again");
  off();
});

test("makeTicker({ align }): a lost chain is caught even when the TV's clock has just been set back", async (t) => {
  /* Node's mock clock moves timers and Date together, so setting it back would hold every
     pending timer back too. On a TV the timers run on a monotonic clock and only
     Date.now() is corrected, so here the timers are mocked alone and Date.now() is
     driven by hand: BASE + elapsed + offset. */
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  lendReportError(t);
  const BASE = 6_000_000;
  let elapsed = 0;
  let offset = 0;
  t.mock.method(Date, "now", () => BASE + elapsed + offset);
  const run = (until) => { while (elapsed < until) { elapsed += 1; t.mock.timers.tick(1); } };
  const { makeTicker } = await import("../components/ticker.ts");
  const mocked = globalThis.setTimeout;
  let drop = false;
  globalThis.setTimeout = (fn, ms, ...rest) => mocked(drop ? () => {} : fn, ms, ...rest);
  t.after(() => { globalThis.setTimeout = mocked; });
  const ticker = makeTicker(1000, { align: true });
  const seen = [];
  const off = ticker.subscribe(() => seen.push(ticker.get()));
  run(1500);
  drop = true;
  run(2500); // the tick at +2005 fires; the one it aims is swallowed
  drop = false;
  offset = -3_600_000; // and the TV's clock is corrected back an hour
  run(4999);
  assert.deepEqual(seen, [6_001_005, 6_002_005]);
  /* The guard's look at +5000 finds the last tick an hour in the FUTURE. Measured one
     way only it would wait out that hour; measured both ways it acts now, and the chain
     re-aims on the corrected clock's whole seconds. */
  run(7500);
  assert.deepEqual(seen, [6_001_005, 6_002_005, 2_405_000, 2_406_005, 2_407_005]);
  off();
});

test("makeTicker({ align }): leaving and rejoining inside a tick leaves one chain, not two", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 5_000_000 });
  lendReportError(t);
  const { makeTicker } = await import("../components/ticker.ts");
  const ticker = makeTicker(1000, { align: true });
  const seen = [];
  const count = () => seen.push(ticker.get());
  /* The only subscriber leaves during the first tick and a new one joins at once. The
     ticker stops, starts again with a timeout of its own, and the tick still running
     then re-aims in its finally. aim() clearing the pending timeout keeps that to one
     chain; without it (and before 19 Nov) every second after this ticked twice. Set's
     forEach visits the newcomer in the same pass, hence the first entry. */
  let off = ticker.subscribe(() => { off(); off = ticker.subscribe(count); });
  stepTo(t, 5_004_500);
  assert.deepEqual(seen, [5_001_005, 5_002_005, 5_003_005, 5_004_005]);
  off();
});

test("makeTicker (plain interval): one throwing subscriber does not starve the rest", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 4_000_000 });
  const reported = lendReportError(t);
  const { makeTicker } = await import("../components/ticker.ts");
  const ticker = makeTicker(15_000);
  const seen = [];
  const offBad = ticker.subscribe(() => { throw new Error("bad subscriber"); });
  const off = ticker.subscribe(() => seen.push(ticker.get()));
  stepTo(t, 4_045_000);
  // Before 19 Nov the interval kept going but forEach stopped at the throw: [].
  assert.deepEqual(seen, [4_015_000, 4_030_000, 4_045_000]);
  assert.equal(reported.length, 3);
  offBad();
  off();
});

/* Phoenix Throwball's crest, 2026-10-26 — Aniket: "add this logo to the booking calendar as
   well as show it on the TV with their booking". The marks are .tsx, which node cannot
   load, so these read the source; the files are read too, because a missing or wrong asset
   fails silently on a wall — a broken-image box beside their name, or a white square if the
   team's original JPEG (opaque white background) is dropped in instead. */
function webpCanvas(path) {
  const buf = readFileSync(new URL(path, import.meta.url));
  assert.equal(buf.subarray(0, 4).toString("latin1"), "RIFF", path);
  assert.equal(buf.subarray(8, 16).toString("latin1"), "WEBPVP8X", path);
  assert.equal(buf[20] & 0x10, 0x10, `${path}: alpha flag — the white background is cut out`);
  return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1, size: statSync(new URL(path, import.meta.url)).size };
}

test("Phoenix's crest ships at both sizes, with transparency, kept small", () => {
  const small = webpCanvas("../../public/partners/phoenix-128.webp");
  const big = webpCanvas("../../public/partners/phoenix-256.webp");
  assert.deepEqual([small.w, small.h, big.w, big.h], [128, 128, 256, 256]);
  assert.ok(small.size < 20_000, `phoenix-128.webp is ${small.size} bytes`);
  assert.ok(big.size < 50_000, `phoenix-256.webp is ${big.size} bytes`);
});

test("the crest is on the calendar's and the TVs' throwball marks, beside the name, and nobody else's", () => {
  const cal = readFileSync(new URL("../components/CalPartnerMark.tsx", import.meta.url), "utf8");
  const tv = readFileSync(new URL("../reception/ReceptionBoard.tsx", import.meta.url), "utf8");
  const branch = (src, open) => {
    const at = src.indexOf(open);
    assert.ok(at > 0, open);
    return src.slice(at, src.indexOf("\n  }\n", at));
  };
  const calTb = branch(cal, 'if (org === "throwball")');
  assert.match(calTb, /src="\/partners\/phoenix-128\.webp"/);
  assert.match(calTb, />Phoenix</, "the name stays in type under the crest");
  const tvTb = branch(tv, 'if (brand === "throwball")');
  assert.match(tvTb, /src="\/partners\/phoenix-256\.webp"/);
  assert.match(tvTb, />Phoenix</);
  assert.match(tvTb, />Throwball</);
  /* Exactly one use per file: the crest must not leak into another partner's branch or
     the private-hire fall-through. */
  assert.equal(cal.match(/\/partners\/phoenix-/g).length, 1);
  assert.equal(tv.match(/\/partners\/phoenix-/g).length, 1);
});

/* Larger names and times in reception's NOW area (2026-11-15, Aniket: "make the ON NOW
   names and times larger"). Reception only — the badminton and cricket TVs share
   NowArea and have ~40px to spare — and back to 1x at four groups on court, which ran
   53px past the area at the larger size. Source reads: the sizes themselves were
   measured in the mock-up, not here. */
test("NOW_SCALE: only reception passes it, and four or more on court draw at 1x", () => {
  const rb = readFileSync(new URL("../reception/ReceptionBoard.tsx", import.meta.url), "utf8");
  const sb = readFileSync(new URL("../reception/SportBoard.tsx", import.meta.url), "utf8");
  // 1x in a box the unbooked takeover has made narrow (2026-12-12, ReceptionBoard's Narrow).
  assert.equal(rb.match(/<NowArea p=\{p\} today=\{today\} scale=\{nWide > 0 \? 1 : NOW_SCALE\} \/>/g)?.length, 1);
  assert.doesNotMatch(sb, /scale=/);
  assert.match(rb, /const s = p\.now\.length >= 4 \? 1 : scale;/);
  assert.match(rb, /<NowScale\.Provider value=\{s\}>/);
  // the time line shrinks to fit rather than being cut
  assert.match(rb, /<FitLine style=\{\{ fontSize: `calc\(\$\{size\} \* var\(--vw\) \* var\(--fit, 1\)\)`/);
});

/* The time-up chime (2026-11-15, Aniket: "build the chime at time-up"). The rules are
   app/board/chime-pure.ts; the sound is app/components/TimeUpChime.tsx. */
const C = await import("./chime-pure.ts");

test("chimeDue: only TIME UP, only in its first 20 s", () => {
  assert.equal(C.chimeDue("timeUp", 0), true);
  assert.equal(C.chimeDue("timeUp", 19_999), true);
  assert.equal(C.chimeDue("timeUp", C.CHIME_WINDOW_MS), false, "a TV waking later does not ring a stale TIME UP");
  assert.equal(C.chimeDue("timeUp", -1), false, "never before the end");
  for (const f of ["none", "offIn", "offSec", "endsIn"]) assert.equal(C.chimeDue(f, 500), false, f);
});

test("one chime per end instant; a sport rings only where its set lists it", () => {
  assert.equal(C.chimeKey(1763240400000), C.chimeKey(1763240400000.4));
  assert.notEqual(C.chimeKey(1763240400000), C.chimeKey(1763242200000));
  assert.equal(C.chimesFor(["Badminton"], "Badminton"), true);
  assert.equal(C.chimesFor(["Badminton"], "Cricket"), false);
  assert.equal(C.chimesFor(["Badminton"], "badminton"), false, "exact names, as the feed gives them");
  assert.equal(C.chimesFor(undefined, "Badminton"), false);
  assert.equal(C.chimesFor([], "Squash"), false);
});

test("the test mode cycles the three levels, or holds a pinned one; nothing can clip", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => C.testLevel(n).level), [1, 2, 3, 1, 2]);
  assert.deepEqual(C.testLevel(0, 2), { level: 2, gain: C.CHIME_TEST_LEVELS[1] });
  assert.equal(C.testLevel(5, 9).level, 3, "an out-of-range pin is ignored");
  for (let i = 1; i < C.CHIME_TEST_LEVELS.length; i++) assert.ok(C.CHIME_TEST_LEVELS[i] > C.CHIME_TEST_LEVELS[i - 1]);
  assert.ok(Math.max(...C.CHIME_TEST_LEVELS) <= 1 && C.CHIME_GAIN > 0 && C.CHIME_GAIN <= 1);
  assert.ok(Math.abs(C.CHIME_PEAK - C.CHIME_PARTIALS.reduce((s, [, a]) => s + a, 0)) < 1e-9);
  assert.ok(C.CHIME_TEST_FOR_MS > C.CHIME_TEST_EVERY_MS, "the test stops by itself");
});

test("the countdown rings the chime; the TV's own list decides; the test mode is on every TV page", () => {
  const rb = readFileSync(new URL("../reception/ReceptionBoard.tsx", import.meta.url), "utf8");
  const tv = readFileSync(new URL("../components/TvScreen.tsx", import.meta.url), "utf8");
  const tc = readFileSync(new URL("../components/TimeUpChime.tsx", import.meta.url), "utf8");
  // NudgedFoot is the only caller: the countdown is the only thing that rings.
  assert.equal(rb.match(/useTimeUpChime\(/g)?.length, 1);
  // The countdown rings for private bookings only (2026-11-16); every end rings from SportBoard.
  assert.match(rb, /useTimeUpChime\(sport, nudge\.endMs, face\.kind, ms, !e\.brand\);/);
  assert.match(tc, /const on = privateHire && chimesFor\(sports, sport\);/);
  // The TV's own list, around the whole page; the sound check on every TV page.
  assert.match(tv, /<ChimeSportsProvider sports=\{chimeOf\(tv\)\} announce=\{announceOf\(tv\)\}>\s*<ChimeTest \/>/);
  // A sport rings only where the list names it.
  assert.match(tc, /const on = privateHire && chimesFor\(sports, sport\);/);
  // Claimed BEFORE it plays, so two entries ending together cannot both ring; a refused
  // ring gives the claim back so the next second retries.
  assert.match(tc, /if \(!claim\(key\)\) return;[\s\S]{0,400}?void play\(CHIME_GAIN, strikes\)\.then\(\(r\) => \{\s*if \(r === "played"\) return;\s*release\(key\);/);
  // The sport's own sound, the way the set can play it.
  assert.match(tc, /const strikes = chimeStrikes\(sport\);\s*const play = chimeVia\(navigator\.userAgent\) === "tone" \? playChime : playChimeClip;/);
  // Only on a paired screen: no board key, no chime (a public /reception never rings).
  assert.match(tc, /const list = keyed && sports \? sports : NONE;/);
});

test("each sport has its own sound; Silk plays the tone, the VIZIOs the clip (2026-11-16)", () => {
  const sig = (s) => C.chimeStrikes(s).map((x) => `${x.at}:${x.hz}`).join(",");
  assert.equal(sig("Cricket"), sig(null), "cricket keeps the approved ding-dong");
  assert.notEqual(sig("Badminton"), sig("Cricket"));
  assert.notEqual(sig("Squash"), sig("Cricket"));
  assert.notEqual(sig("Squash"), sig("Badminton"));
  assert.equal(sig("toString"), sig(null), "an unknown sport rings the ding-dong");
  for (const s of ["Cricket", "Badminton", "Squash"]) {
    const st = C.chimeStrikes(s);
    assert.ok(st.length >= 2 && st.every((x, i) => i === 0 || x.at > st[i - 1].at), s);
  }
  const SILK = "Mozilla/5.0 (Linux; Android 9; AFTDCT31) AppleWebKit/537.36 (KHTML, like Gecko) Silk/138.20.3 like Chrome/138.0.7204.244 Safari/537.36";
  const VIZIO = "Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.6613.194 Safari/537.36 CrKey/1.0.999999 VIZIO SmartCast/1.8.1768.1 Conjure/128.1.8";
  assert.equal(C.chimeVia(SILK), "tone");
  assert.equal(C.chimeVia(VIZIO), "clip");
});

test("the sound check's URL carries an absolute deadline, at most 3 hours ahead", () => {
  const now = Date.UTC(2026, 10, 15, 20, 0, 0);
  assert.equal(C.testUntil(null, now), null);
  assert.equal(C.testUntil("1", now), null, "the old ?chimetest=1 does nothing");
  assert.equal(C.testUntil(String(now + 30 * 60_000), now), now + 30 * 60_000);
  assert.equal(C.testUntil("2026-11-15T20:30:00Z", now), now + 30 * 60_000);
  assert.equal(C.testUntil(String(now - 1), now), null, "past: silent");
  assert.equal(C.testUntil(String(now + 4 * 3600_000), now), null, "too far ahead: refused");
  assert.equal(C.testUntil("soon", now), null);
});

/* Spoken announcements on the cricket TV (2026-11-16): "ending in 5 minutes" while the
   extend codes show, "your booking has ended" when nobody is next. chime-pure.ts SPOKEN
   ANNOUNCEMENTS; the clips are public/tv/announce/, made by scripts/announce/make_clips.py. */
test("announcements: due in the first 20 s at T-5 (ending) and at T (ended), never otherwise", () => {
  const M = 60_000;
  assert.equal(C.announceDue("ending", 5 * M), true);
  assert.equal(C.announceDue("ending", 5 * M - 19_999), true);
  assert.equal(C.announceDue("ending", 5 * M - 20_000), false);
  assert.equal(C.announceDue("ending", 5 * M + 1), false, "not before T-5");
  assert.equal(C.announceDue("ended", 0), true);
  assert.equal(C.announceDue("ended", -19_999), true);
  assert.equal(C.announceDue("ended", -20_000), false);
  assert.equal(C.announceDue("ended", 1), false, "not before the end");
  assert.notEqual(C.announceKey("ending", 1), C.announceKey("ended", 1));
});

test("announcements: lane phrases, clip names, and every clip the code can ask for exists", () => {
  assert.equal(C.lanePhrase(["2"]), "lane 2");
  assert.equal(C.lanePhrase(["1", "3"]), "lanes 1 and 3");
  assert.equal(C.lanePhrase(["1", "2", "3"]), "lanes 1, 2 and 3");
  assert.equal(C.announceClip("Cricket", "ending", ["3", "1"]), "/tv/announce/cricket-ending-1-3.mp3");
  assert.equal(C.announceClip("Cricket", "ended", ["2"], 15), "/tv/announce/cricket-ended.mp3");
  assert.equal(C.announceClip("Cricket", "ended", ["2"], 5), "/tv/announce/cricket-ended-5.mp3");
  assert.equal(C.announceClip("Cricket", "ended", ["2"], 10), "/tv/announce/cricket-ended-10.mp3");
  assert.equal(C.announceClip("Cricket", "ended", ["2"]), "/tv/announce/cricket-ended-10.mp3");
  assert.equal(C.announceClip("Cricket", "ended", ["2"], 20), null, "no clip for a time that was not recorded");
  assert.equal(C.announceClip("Cricket", "ending", ["4"]), null, "no clip for a lane that was not recorded");
  assert.equal(C.announceClip("Cricket", "ending", []), null);
  assert.equal(C.announceClip("Badminton", "ending", ["2", "1"]), "/tv/announce/badminton-ending-1-2.mp3");
  assert.equal(C.lanePhrase(["1", "3"], C.ANNOUNCE_NOUN.Badminton), "courts 1 and 3");
  assert.equal(C.announceClip("Squash", "ended", []), null, "squash does not speak");
  assert.equal(C.announceClip("toString", "ended", []), null);
  const want = [];
  for (const [sport, lanes] of Object.entries(C.ANNOUNCE_LANES)) {
    for (const set of C.laneSets(lanes)) want.push(C.announceClip(sport, "ending", set));
    for (const m of C.ENDED_MINUTES) want.push(C.announceClip(sport, "ended", [], m));
  }
  assert.equal(want.length, 20);
  for (const url of want) {
    const size = statSync(new URL(`../../public${url}`, import.meta.url)).size;
    assert.ok(size > 20_000, `${url} is missing or empty`);
  }
});

test("the recording script's chime and lanes are the TV's", () => {
  const py = readFileSync(new URL("../../scripts/announce/make_clips.py", import.meta.url), "utf8");
  for (const sport of Object.keys(C.ANNOUNCE_LANES)) {
    const strikes = C.chimeStrikes(sport).map((s) => `(${s.at}, ${s.hz})`).join(", ");
    assert.ok(py.includes(`"${sport.toLowerCase()}": [${strikes}]`), `${sport}'s chime`);
    assert.ok(py.includes(`"${sport.toLowerCase()}": "${C.ANNOUNCE_NOUN[sport]}"`), `${sport}'s noun`);
  }
  const partials = C.CHIME_PARTIALS.map(([m, a]) => `(${m}, ${a})`).join(", ");
  assert.ok(py.includes(`PARTIALS = [${partials}]`), "PARTIALS");
  assert.ok(py.includes(`ATTACK_S = ${C.CHIME_ATTACK_S}`), "ATTACK_S");
  assert.ok(py.includes(`DECAY_S = ${C.CHIME_DECAY_S}`), "DECAY_S");
  assert.ok(py.includes(`GAIN = ${C.CHIME_GAIN}`), "GAIN");
  assert.ok(py.includes(`LANES = [${C.ANNOUNCE_LANES.Cricket.map((l) => `"${l}"`).join(", ")}]`), "LANES");
  assert.ok(py.includes('VOICE = "en-US-JennyNeural"'), "Jenny, his choice");
});

test("the cricket board runs the announcer; the clip test only plays names from /tv/announce", () => {
  const sb = readFileSync(new URL("../reception/SportBoard.tsx", import.meta.url), "utf8");
  const tc = readFileSync(new URL("../components/TimeUpChime.tsx", import.meta.url), "utf8");
  assert.match(sb, /useCourtAnnouncements\(sport, p\?\.now \?\? NO_ENTRIES, p\?\.upNext \?\? NO_ENTRIES, p\?\.upcoming \?\? NO_ENTRIES\);/);
  // A partner never hears "ended", and "ending" needs the codes on screen.
  assert.match(tc, /if \(!e\.brand && n\.kind === "free"\) \{/);
  assert.match(tc, /if \(n\.scan\) f\.ending\.add\(c\);/);
  assert.match(tc, /ended: f\.ended\.size && !busy \?/);
  assert.match(tc, /const spoken = keyed && announce \? announce : NONE;/);
  assert.ok(tc.includes(String.raw`/^[a-z]+-(ended|ending(-\d)+)$/.test(say)`), "the clip test's name filter");
});

/* 2026-12-29: "for all private bookings (not CCCA PBA or our regulars like jeyaram and Rohitha),
   turn the light on and off 5 mins from the booking". The TV cannot tell a regular from anybody
   else, so what it says comes from the lights' own schedule. 2027-01-02: "for everyone, turn the
   lights off 10 mins after their booking, including PBA and CCCA, but turn on 5 mins before". */
test("'ended' says when the lights really go off: 10 for everybody, and whatever the lights say", () => {
  const at = (hm) => Date.parse(`2026-12-30T${hm}:00.000Z`);
  const lights = (...w) => ({ sports: ["badminton"], now: "", bridge: null, windows: w.map(([on, off]) => ({ zone: "badminton", on_at: new Date(at(on)).toISOString(), off_at: new Date(at(off)).toISOString() })) });
  const end = at("20:00");
  const says = (l) => C.endedMinutes(end, L.lightsOffAfter("Badminton", l, end));
  assert.equal(says(lights(["18:55", "20:10"])), 10, "every booking since 2027-01-02");
  assert.equal(says(lights(["18:55", "20:10"], ["20:25", "21:40"])), 10, "booked again half an hour later: dark between");
  assert.equal(says(lights(["18:55", "20:10"], ["20:10", "21:25"])), null, "booked again 15 minutes later: it stays lit");
  assert.equal(says(lights(["18:55", "20:05"])), 5, "the older numbers still speak");
  assert.equal(says(lights(["18:45", "20:15"])), 15);
  assert.equal(says(lights(["18:55", "21:35"])), null, "the hall stays lit for somebody else: say nothing");
  assert.equal(says(lights(["18:55", "20:05"], ["20:55", "22:05"])), 5, "dark, then lit again later");
  assert.equal(says(lights(["18:55", "20:05"], ["20:00", "21:05"])), null, "two spans that overlap are one");
  // Nothing to go by: the rule everybody has.
  assert.equal(says(undefined), 10);
  assert.equal(says({ sports: "junk" }), 10);
  assert.equal(says(lights(["10:00", "11:00"])), 10);
  assert.equal(C.endedMinutes(end, NaN), 10);
  assert.equal(L.lightsOffAfter("Cricket", lights(["18:55", "20:05"]), end), null, "another sport's lights");
});

test("'ended' only when the lights line is true: nobody on or starting within 15 min", () => {
  const today = "2026-11-16", tom = "2026-11-17";
  const end = 19 * 60;
  assert.equal(C.zoneBusyAfter(end, today, [{ date: today, to: end }], [], tom), false, "only the ending booking itself");
  assert.equal(C.zoneBusyAfter(end, today, [{ date: today, to: end + 30 }], [], tom), true, "another lane still on");
  assert.equal(C.zoneBusyAfter(end, today, [], [{ date: today, from: end + 10 }], tom), true, "next group in 10 min");
  assert.equal(C.zoneBusyAfter(end, today, [], [{ date: today, from: end + 15 }], tom), false, "15 min on, the lights themselves decide (endedMinutes)");
  assert.equal(C.zoneBusyAfter(1435, today, [], [{ date: tom, from: 5 }], tom), true, "across midnight");
  assert.equal(C.zoneBusyAfter(1435, today, [], [{ date: tom, from: 30 }], tom), false);
});

/* 2027-01-02, Aniket: "add the chime for every booking, including PBA and CCCA". */
test("every booking rings at its end, whoever is next or nobody, unless it carries on", () => {
  const pb = (courtId, from, to, o = {}) => ({ date: DAY, courtId, from, to, kind: "programme", org: "philadelphia-badminton", who: "Philadelphia Badminton", ...o });
  const hire = (courtId, from, to) => ({ date: DAY, courtId, from, to, kind: "booking" });
  const ends = (blocks, now) => L.bookingEnds(blocks, DAY, now);
  const six = 18 * 60;
  assert.deepEqual(ends([pb("a", 960, six)], six), [six], "nobody next");
  assert.deepEqual(ends([pb("a", 960, six), hire("a", six, six + 60)], six + 0.1), [six], "another group next");
  assert.deepEqual(ends([pb("a", 960, six), pb("b", 960, six)], six), [six], "two courts, one end");
  assert.deepEqual(ends([pb("a", 960, six), pb("a", six, six + 60)], six), [], "the same partner straight after");
  assert.deepEqual(ends([pb("a", 960, six), pb("a", six + 15, six + 75)], six), [], "back in 15 minutes: its lights stay on");
  assert.deepEqual(ends([pb("a", 960, six), pb("a", six + 30, six + 90)], six), [six], "back in half an hour: dark between");
  assert.deepEqual(ends([pb("a", 960, six), pb("b", 960, six), pb("a", six, six + 60)], six), [six], "court b is done, court a is not");
  assert.deepEqual(ends([pb("a", 960, six, { continues: true })], six), [], "the platform says it carries on");
  assert.deepEqual(ends([hire("a", 960, six)], six), [six], "a private booking");
  assert.deepEqual(ends([hire("a", 960, six), hire("b", 960, six + 60)], six), [six], "with another court still on");
  assert.deepEqual(ends([hire("a", 960, six), hire("a", six, six + 60)], six), [six], "two strangers back to back");
  assert.deepEqual(ends([{ date: DAY, courtId: "a", from: 960, to: six, kind: "programme", who: "Open house" }], six), [six], "an event");
  assert.deepEqual(ends([pb("a", 960, six)], six - 2), [], "not yet");
  assert.deepEqual(ends([pb("a", 960, six)], six + 2.9), [six], "the TV is back from the replay screen");
  assert.deepEqual(ends([pb("a", 960, six)], six + 3.1), [], "long over");
});

test("the end chime: once, from the third second to a minute and a half, and never over the spoken clip", () => {
  assert.equal(C.endChimeDue(0), false);
  assert.equal(C.endChimeDue(2_000), true);
  assert.equal(C.endChimeDue(89_999), true);
  assert.equal(C.endChimeDue(90_000), false);
  const tc = readFileSync(new URL("../components/TimeUpChime.tsx", import.meta.url), "utf8");
  const sb = readFileSync(new URL("../reception/SportBoard.tsx", import.meta.url), "utf8");
  const hook = tc.slice(tc.indexOf("export function useBookingEndChime"));
  assert.match(hook, /const on = chimesFor\(sports, sport\);/);
  assert.match(hook, /if \(played\(announceKey\("ended", endMs\)\)\) continue;[^\n]*\n\s*const key = chimeKey\(endMs\);\s*if \(claim\(key\)\) ring\(sport, key, /);
  // A refused ring gives its claim back, so the next second tries again.
  assert.match(tc, /void play\(CHIME_GAIN, chimeStrikes\(sport\)\)\.then\(\(r\) => \{\s*if \(r === \"played\"\) return;\s*release\(key\);/);
  assert.match(sb, /useBookingEndChime\(sport, p\?\.bookingEnds \?\? NO_ENDS\);/);
});

/* 2027-01-02: "for the last 10 mins after the booking ends, do we put up something", "yes, add it",
   "please vacate the courts now or extend (if we have an extend option)". */
test("LIGHTS OFF IN 9:41: the hall's last ten minutes, whoever's booking it was, and only then", () => {
  const ms0 = Date.parse(`${DAY}T05:00:00.000Z`); // any midnight: only the differences matter
  const at = (min) => ms0 + min * 60_000;
  const six = 18 * 60;
  const feed = (...w) => ({ sports: ["badminton"], now: "", bridge: null, windows: w.map(([on, off]) => ({ zone: "badminton", on_at: new Date(at(on)).toISOString(), off_at: new Date(at(off)).toISOString() })) });
  const hire = (courtId, from, to, date = DAY) => ({ date, courtId, from, to, kind: "booking" });
  const pb = (courtId, from, to) => ({ date: DAY, courtId, from, to, kind: "programme", org: "philadelphia-badminton" });
  const out = (l, blocks, now) => L.lightsOut("Badminton", l, L.lightChip("Badminton", l, at(now)), blocks, DAY, now, at(now));
  const one = feed([six - 65, six + 10]);
  const want = { endMs: at(six), offMs: at(six + 10) };
  assert.deepEqual(out(one, [hire("a", six - 60, six)], six), want, "from the end itself");
  assert.deepEqual(out(one, [pb("a", six - 60, six)], six + 9.9), want, "a partner's too, to the last second");
  assert.equal(out(one, [hire("a", six - 60, six)], six - 0.5), null, "not before the end");
  assert.equal(out(one, [hire("a", six - 60, six)], six + 10), null, "dark: gone");
  assert.equal(out(feed([six - 65, six + 70]), [hire("a", six - 60, six), hire("b", six, six + 60)], six + 1), null, "another court keeps the hall lit");
  assert.equal(out(one, [hire("a", six - 180, six - 120)], six + 1), null, "lights on by text: nobody's time is up");
  assert.equal(out({ ...one, sports: [] }, [hire("a", six - 60, six)], six + 1), null, "no automatic lights");
  // Booked again half an hour later: says when, and when the lights are back.
  const again = feed([six - 65, six + 10], [six + 25, six + 100]);
  assert.deepEqual(out(again, [hire("a", six - 60, six), hire("a", six + 30, six + 90)], six + 6), { ...want, nextAt: six + 30, backOnAt: six + 25 });
  assert.deepEqual(out(feed([six - 65, six + 10], [six + 75, six + 150]), [hire("a", six - 60, six), hire("a", six + 80, six + 140)], six + 6), want, "more than an hour off is not named");
  // A booking that ended at midnight is not in the new day's feed.
  assert.deepEqual(out(feed([-65, 10]), [], 2), { endMs: at(0), offMs: at(10) });
  assert.equal(L.lightsOutUp(want, 0), false, "before the page's clock starts");
  assert.equal(L.lightsOutUp(want, at(six) - 1), false);
  assert.equal(L.lightsOutUp(want, at(six)), true);
  assert.equal(L.lightsOutUp(want, at(six + 10)), false);
  assert.equal(L.lightsOutUp(null, at(six)), false);
});

test("the countdown's second chime, its words, and what it takes the place of", () => {
  assert.equal(C.lightsChimeDue(120_001), false);
  assert.equal(C.lightsChimeDue(120_000), true);
  assert.equal(C.lightsChimeDue(100_001), true);
  assert.equal(C.lightsChimeDue(100_000), false);
  assert.match(C.lightsChimeKey(5), /^chime:/, "pruned with the others");
  const lo = readFileSync(new URL("../reception/LightsOut.tsx", import.meta.url), "utf8");
  const sb = readFileSync(new URL("../reception/SportBoard.tsx", import.meta.url), "utf8");
  assert.ok(lo.includes('`Please vacate the ${place} now${canExtend ? " or extend" : ""}`'));
  assert.match(lo, /useLightsOutChime\(sport, out\.offMs\);/);
  // "or extend" only while the codes to extend are really on the screen.
  assert.match(sb, /<LightsOutPanel out=\{p\.lightsOut\} sport=\{p\.sport\} canExtend=\{offerUp\} \/>/);
  // It wins over the unbooked-court takeover, and holds the slides off.
  assert.match(sb, /!offerUp && !dark && !closing \? asked : NORMAL_VIEW/);
  assert.match(sb, /drawn=\{draw\.view !== "normal" \|\| dark\}/);
});
