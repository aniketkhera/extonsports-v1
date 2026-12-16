/* What the closing screen must never get wrong, 2026-12-15 (closing-pure.ts, ClosingScreen.tsx).
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test, on the .ts sources; Node strips the types itself)

   Why committed: the digits on this screen open the building, and everything that would leak
   them, keep them up too long or put them up where they do not belong type-checks. So does a
   screen that tells an arriving group to lock up. The contract is closing-screen.fixture.json,
   the same file as in orangish-app: its producer gives exactly these answers, and this reads
   them. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* Same resolver as screen-pure.test.mjs: the sources import extensionless. */
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(specifier)) throw err;
      return nextResolve(specifier + ".ts", context);
    }
  },
});

const C = await import("./closing-pure.ts");
const { TV_SCREENS } = await import("./tv-screens.ts");
const { relaySlots } = await import("../../lib/court-slots-relay.ts");
const stub = await import("../../scripts/closing-demo/stub.mjs");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const FX = JSON.parse(read("app/components/closing-screen.fixture.json"));
const CASES = Object.keys(FX).filter((k) => k !== "_");

/** 15 Dec 2026, club time. */
const at = (h, m = 0, s = 0) => Date.UTC(2026, 11, 15, h + 5, m, s);
const mark = (ms) => ({ perf: ms, wall: 1_800_000_000_000 + ms });
/** An answer as a TV holds it: asked for and come at 0 on its own clocks. */
const taken = (body, extra = {}) => {
  const answer = C.parseClosing(body);
  assert.ok(answer, "the answer does not parse");
  return { answer, sent: mark(0), got: mark(0), missed: false, ...extra };
};
const faceAt = (body, ms = 0, extra) => C.closingFace(taken(body, extra), mark(ms), "reception");
/** The same on another TV, which matters only to what it says about where the code is. */
const faceOn = (tv, body, ms = 0) => C.closingFace(taken(body), mark(ms), tv);
const withClosing = (name, change) => ({ ...FX[name], closing: { ...FX[name].closing, ...change } });

/* ── The contract ──────────────────────────────────────────────────────────── */

test("every answer in the shared fixture is read", () => {
  assert.equal(CASES.length, 9, "the fixture changed: copy it again and look at each new case");
  for (const k of CASES) assert.ok(C.parseClosing(FX[k]), k);
});

test("nothing soon, and an armed screen, draw nothing", () => {
  assert.equal(faceAt(FX.nothing_soon), null);
  assert.equal(faceAt(FX.reception_armed), null);
  assert.equal(faceOn("cricket", FX.court_tv_before_the_end), null); // it starts at the end
});

test("reception before the end: the time, and the digits in two groups", () => {
  assert.deepEqual(faceAt(FX.reception_before), {
    after: false, endsAt: "10:00 PM", lightsOffAt: "10:15 PM",
    code: { groups: ["123", "4567"], until: "11:00 PM" }, onTvs: null, phone: "(484) 252-2523",
  });
});

test("after the end, on reception and on a court TV", () => {
  for (const k of ["reception_after", "court_tv_after"]) {
    const f = faceAt(FX[k]);
    assert.equal(f.after, true, k);
    assert.deepEqual(f.code.groups, ["123", "4567"], k);
  }
});

test("a TV without digits says where the code is, and has none to draw", () => {
  const message = faceOn("vestibule", FX.message_screen);
  assert.equal(message.code, null);
  assert.deepEqual(message.onTvs, ["On the", "reception", "TV"]);
  const none = faceAt(FX.no_code_tonight);
  assert.equal(none.code, null);
  assert.equal(none.onTvs, null);
});

/* "other_screen" says that another TV has the code, not which. Once the booking has ended the
   badminton and cricket TVs alone are enough for that, so "on the reception TV" could send the
   last people out to a TV with no code (review, 16 Dec). */
test("after the end the words name all three TVs that may have the code, not reception alone", () => {
  const after = { ...FX.message_screen, now: FX.reception_after.now };
  for (const tv of ["vestibule", "outside"]) {
    assert.equal(faceOn(tv, after).onTvs.join(" "), "On the reception, badminton and cricket TVs", tv);
    // The same answer, drawn across the end on the TV's own clock.
    const last = { ...FX.message_screen, now: new Date(at(21, 59, 50)).toISOString() };
    assert.equal(faceOn(tv, last, 9_000).onTvs.join(" "), "On the reception TV", tv);
    assert.equal(faceOn(tv, last, 10_000).onTvs.join(" "), "On the reception, badminton and cricket TVs", tv);
  }
});

test("a TV never sends people to itself", () => {
  // Reception, badminton or cricket with no digits of its own: its showing could not be recorded.
  const after = { ...FX.message_screen, now: FX.reception_after.now };
  assert.equal(faceOn("reception", after).onTvs.join(" "), "On the badminton and cricket TVs");
  assert.equal(faceOn("badminton", after).onTvs.join(" "), "On the reception and cricket TVs");
  assert.equal(faceOn("cricket", after).onTvs.join(" "), "On the reception and badminton TVs");
  // Before the end too, should a court TV ever be set to start early.
  for (const { id } of TV_SCREENS) {
    for (const body of [FX.message_screen, after]) assert.ok(!faceOn(id, body).onTvs.join(" ").includes(id), id);
  }
});

test("no automatic lights: no line about them", () => {
  assert.equal(faceAt(FX.no_automatic_lights).lightsOffAt, null);
});

test("anything that is not the contract is not an answer", () => {
  const bad = [
    null, [], "x", {}, { ...FX.reception_before, v: 2 }, { ...FX.reception_before, now: "soon" },
    { ...FX.reception_before, nextPollMs: "15000" }, { v: 1, now: FX.reception_before.now, nextPollMs: 15000 },
    withClosing("reception_before", { endsAt: null }),
    withClosing("reception_before", { until: FX.reception_before.closing.endsAt }),
    withClosing("reception_before", { from: FX.reception_before.closing.until }),
    withClosing("reception_before", { lightsOffAt: undefined }),
    withClosing("reception_before", { codeWhere: "somewhere" }),
    withClosing("reception_before", { code: null }), // "here", with nothing to show
    withClosing("reception_before", { codeWhere: "other_screen" }), // digits that say they are elsewhere
    withClosing("reception_before", { code: { digits: 1234567, until: FX.reception_before.closing.code.until } }),
    withClosing("reception_before", { code: { digits: "12 34", until: FX.reception_before.closing.code.until } }),
    withClosing("reception_before", { code: { digits: "", until: FX.reception_before.closing.code.until } }),
    withClosing("reception_before", { code: { digits: "1234567", until: null } }),
    withClosing("reception_before", { tz: "Exton" }),
  ];
  bad.forEach((b, i) => assert.equal(C.parseClosing(b), null, `bad answer ${i}`));
  // A key nobody here knows is ignored.
  assert.ok(C.parseClosing({ ...withClosing("reception_before", { more: 1 }), more: 1 }));
});

/* The phone is typed by hand in the club's settings. It is one line of the page; the digits and
   the rest of the answer do not go with it (review, 16 Dec: an "ext 2" in that box kept every TV
   dark all evening). */
test("a phone number this page cannot draw costs the phone line, and nothing else", () => {
  const good = faceAt(FX.reception_before);
  assert.equal(good.phone, "(484) 252-2523");
  for (const phone of ["(484) 252-2523 ext 2", "484-252-2523 or 2524, ask for Sam", "<b>call</b>", "", "12", 4842522523, undefined, null, {}]) {
    const body = withClosing("reception_before", { phone });
    assert.ok(C.parseClosing(body), `${JSON.stringify(phone)} threw the answer away`);
    assert.deepEqual(faceAt(body), { ...good, phone: null }, JSON.stringify(phone));
  }
});

/* ── The clock ─────────────────────────────────────────────────────────────── */

test("the page turns from before to after at the end, and comes down at `until`, on the answer's own clock", () => {
  // Given at 9:55:00.5. This TV's own clock says something else entirely.
  assert.equal(faceAt(FX.reception_before, 60_000).after, false);
  const end = withClosing("reception_before", {});
  end.now = new Date(at(21, 59, 30)).toISOString();
  assert.equal(faceAt(end, 29_000).after, false);
  assert.equal(faceAt(end, 30_000).after, true);
  const last = withClosing("reception_after", {});
  last.now = new Date(at(22, 14, 30)).toISOString();
  assert.ok(faceAt(last, 29_000));
  assert.equal(faceAt(last, 30_000), null);
});

test("an answer older than 90 s is not shown, by either of the TV's clocks", () => {
  const t = taken(FX.reception_before);
  assert.ok(C.closingFace(t, mark(90_000), "reception"));
  assert.equal(C.closingFace(t, mark(90_001), "reception"), null);
  // The set slept: its steady clock stood still, its date did not.
  assert.equal(C.closingFace(t, { perf: 10, wall: mark(0).wall + 3_600_000 }, "reception"), null);
  // Its date was put back an hour: the steady clock still counts.
  assert.equal(C.closingFace(t, { perf: 90_001, wall: mark(0).wall - 3_600_000 }, "reception"), null);
  // Age is counted from the asking, so a slow answer is not fresher than it is.
  assert.equal(C.closingFace({ ...t, sent: mark(-8_000) }, mark(82_001), "reception"), null);
});

test("the digits go when their own time is up, even if the page has not", () => {
  const short = withClosing("reception_after", { code: { digits: "1234567", until: new Date(at(22, 2)).toISOString() } });
  assert.ok(faceAt(short, 51_000).code);
  assert.equal(faceAt(short, 53_000).code, null);
});

test("at `from`: wait for the answer that may carry the digits, unless that poll fails", () => {
  const t = taken(FX.reception_armed); // 9:54:00, 60 s before `from`; says the code is on another screen
  assert.equal(C.closingFace(t, mark(59_999), "reception"), null);
  assert.equal(C.closingFace(t, mark(60_500), "reception"), null);
  const missed = C.afterPoll(t, 0, null, mark(60_000), mark(61_000)).taken;
  const f = C.closingFace(missed, mark(61_000), "reception");
  assert.equal(f.code, null);
  assert.equal(f.onTvs, null, "nobody has said yet where the code is");
  // One that failed before `from` changes nothing: still the poll at `from`, still the wait for it.
  const before = C.afterPoll(t, 0, null, mark(50_000), mark(51_000));
  assert.equal(before.waitMs, 9_000);
  assert.equal(C.closingFace(before.taken, mark(60_500), "reception"), null);
});

/* ── The polls ─────────────────────────────────────────────────────────────── */

test("polls: the platform's pace, held between 5 and 60 s, and exactly at `from`", () => {
  const wait = (body) => C.afterPoll(null, 200, C.parseClosing(body), mark(0), mark(1)).waitMs;
  assert.equal(wait(FX.nothing_soon), 60_000);
  assert.equal(wait(FX.reception_before), 15_000);
  assert.equal(wait({ ...FX.nothing_soon, nextPollMs: 10 }), 5_000);
  assert.equal(wait({ ...FX.nothing_soon, nextPollMs: 3_600_000 }), 60_000);
  assert.equal(wait(FX.reception_armed), 15_000); // 60 s to go: the pace comes first
  const close = { ...FX.reception_armed, now: new Date(at(21, 54, 53)).toISOString() };
  assert.equal(wait(close), 7_000);
  assert.equal(wait({ ...close, now: new Date(at(21, 54, 59)).toISOString() }), 1_000);
});

test("a refusal takes it down at once; a failed poll leaves it to age", () => {
  const t = taken(FX.reception_before);
  for (const status of [401, 403, 404]) assert.deepEqual(C.afterPoll(t, status, null, mark(1), mark(2)), { taken: null, waitMs: 60_000 });
  for (const status of [0, 200, 429, 500, 503]) {
    const r = C.afterPoll(t, status, null, mark(1), mark(2));
    assert.deepEqual(r, { taken: { ...t, missed: true }, waitMs: 15_000 }, String(status));
    assert.equal(C.afterPoll(null, status, null, mark(1), mark(2)).taken, null);
  }
  // Withdrawn (a late booking, an extension, a cancellation): the next answer is the whole truth.
  const gone = C.afterPoll(t, 200, C.parseClosing(FX.nothing_soon), mark(1), mark(2)).taken;
  assert.equal(C.closingFace(gone, mark(3), "reception"), null);
});

test("times are the club's, on a TV in any zone, past midnight too", () => {
  const ms = at(24, 30);
  assert.equal(C.clubTime(ms, "America/New_York"), "12:30 AM");
  assert.equal(C.clubTime(ms, "America/Los_Angeles"), "9:30 PM");
});

test("codes of four to nine digits split into two groups, never losing one", () => {
  for (const d of ["0042", "12345", "123456", "0000000", "12345678", "123456789"]) assert.equal(C.groups(d).join(""), d);
  assert.deepEqual(C.groups("1234567"), ["123", "4567"]);
});

/* ── Where the digits must never be ────────────────────────────────────────── */

const bare = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, ""); // without its comments

/** Every file of the site a browser can be sent, as source: no tests, no fixtures, no scripts. */
function shipped(dir = "app", out = []) {
  for (const e of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) shipped(rel, out);
    else if (/\.(tsx?|css)$/.test(e.name)) out.push(rel);
  }
  return out;
}

test("no code, demo code or fixture is in anything that ships", () => {
  const files = [...shipped("app"), ...shipped("lib")];
  assert.ok(files.length > 100);
  for (const f of files) {
    const src = bare(f);
    assert.ok(!src.includes("closing-screen.fixture"), `${f} uses the fixture`);
    assert.ok(!src.includes("closing-demo"), `${f} uses the demo`);
    assert.ok(!src.includes("1234567"), `${f} holds the made-up code`);
    if (/closing.*\.tsx?$/i.test(f)) assert.doesNotMatch(src, /["'`>]\d{4,9}["'`<]/, `${f} holds something like a code`);
  }
});

test("the digits stay in memory: no storage, no address, no log line, no beat", () => {
  for (const f of ["app/components/closing-pure.ts", "app/components/ClosingScreen.tsx"]) {
    assert.doesNotMatch(bare(f), /localStorage|sessionStorage|indexedDB|document\.cookie|console\.|location|history\.|postMessage|dangerouslySetInnerHTML/, f);
  }
  assert.doesNotMatch(read("app/components/useScreenHeartbeat.ts") + read("app/components/screen-pure.ts"), /[Cc]losing/);
});

test("only a paired TV asks, straight from the platform, with its key in the header alone", () => {
  const src = read("app/components/ClosingScreen.tsx");
  const effect = src.slice(src.indexOf("useEffect(() => {"));
  assert.match(effect, /^useEffect\(\(\) => \{\s+const key = readKey\(\);\s+if \(!key\) return;/);
  assert.match(src, /fetch\(`\$\{PLATFORM\}\/api\/public\/closing-screen`, \{/);
  assert.match(src, /Authorization: `Bearer \$\{key\}`/);
  // And no keyless way round: no route of this site asks for it, and the public relay drops it.
  for (const f of [...shipped("app"), ...shipped("lib")]) {
    if (f !== "app/components/ClosingScreen.tsx") assert.ok(!bare(f).includes("public/closing-screen"), `${f} asks for the closing screen`);
  }
  const relayed = relaySlots({ timeZone: "America/New_York", days: [], courts: [], blocks: [], closing: FX.reception_before.closing }, true);
  assert.ok(!JSON.stringify(relayed).includes("closing") && !JSON.stringify(relayed).includes("1234567"));
});

/* ── On the page ───────────────────────────────────────────────────────────── */

test("it is laid over every TV, between the bands, and puts the rest away", () => {
  const tv = read("app/components/TvScreen.tsx");
  const order = ["<ClosingProvider tv={tv.id}>", "<InterludeProvider>", "{RENDER[tv.shows](tv)}", "<InterludeSlide ", "<ClosingScreen />", "</ClosingProvider>"].map((x) => tv.indexOf(x));
  assert.ok(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), `out of order in TvScreen.tsx: ${order}`);
  const src = read("app/components/ClosingScreen.tsx");
  assert.ok(src.includes("<BetweenBands>") && !/<(ScreenHeader|BookingBand)[\s/>]/.test(src));
  // No promo slide, and no layout B for the box's shell to draw live tiles in.
  assert.match(read("app/components/Interlude.tsx"), /held \|\| closing \? /);
  assert.match(read("app/reception/SportBoard.tsx"), /&& !closing \? asked : NORMAL_VIEW/);
  assert.match(read("app/reception/ReceptionBoard.tsx"), /\(!closing && k && presence\?\.sports\[k\]\) \|\| NORMAL_VIEW/);
});

/* A partner's session (Philadelphia Badminton, the cricket academy) is often the last thing, and
   its people have no booking email (review, 16 Dec). */
test("no code tonight: both pages also give the number to call, when there is one", () => {
  const src = read("app/components/ClosingScreen.tsx");
  const pages = [...src.matchAll(/In your(?:<br \/>| )booking(?:<br \/>| )email/g)].map((m) => src.slice(m.index, m.index + 220));
  assert.equal(pages.length, 2);
  for (const p of pages) assert.match(p, /\{f\.phone && <(\w+)[^>]*>No email\? Call \{f\.phone\}<\/\1>\}/);
});

test("the two pages turn by opacity alone, with no var() in a keyframe", () => {
  const css = read("app/components/closing.module.css");
  const frames = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  assert.equal(frames.length, 2);
  for (const f of frames) assert.match(f, /^(\s*\d+% \{ opacity: [01]; \})+$/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /--color-|filter|box-shadow|transition/);
});

test("the steps are the key-box emails' (orangish-app lib/lockbox-guide.ts)", () => {
  const src = read("app/components/ClosingScreen.tsx");
  for (const line of [
    "Outside, on the wall left of the front doors.", "Type the code, then press the unlock button.", "Pull the bottom cover down. Leave it open.",
    "Use the key. It does not lock by itself.", "Push the cover up until it clicks shut.", "If others are still playing,", "don’t lock up yet.",
  ]) assert.ok(src.includes(line), line);
  // Left open, the box needs no second code: the steps never ask for one.
  assert.doesNotMatch(src.slice(src.indexOf("const STEPS")), /code again|box shut/i);
});

/* ── The demo ──────────────────────────────────────────────────────────────── */

test("the demo's stand-in for the platform gives the contract's own answers", () => {
  const e = stub.evening();
  const give = (tv, name, change) => assert.deepEqual(stub.closingAnswer(stub.TVS[tv], Date.parse(FX[name].now), { ...e, ...change }), FX[name], name);
  give("reception", "nothing_soon");
  give("reception", "reception_armed");
  give("reception", "reception_before");
  give("reception", "reception_after");
  give("cricket", "court_tv_before_the_end");
  give("cricket", "court_tv_after");
  give("vestibule", "message_screen");
  give("reception", "no_code_tonight", { digits: null });
  give("reception", "no_automatic_lights", { lights: false });
});

test("the demo's bad evenings: reception switched off, and reception refused the digits", () => {
  const before = Date.parse(FX.message_screen.now), after = Date.parse(FX.reception_after.now);
  const on = (tv, t, change) => stub.closingAnswer(stub.TVS[tv], t, { ...stub.evening(), ...change }).closing;
  assert.equal(on("reception", after, { off: ["reception"] }), null);
  assert.equal(on("vestibule", before, { off: ["reception"] }).codeWhere, "none");
  assert.equal(on("vestibule", after, { off: ["reception"] }).codeWhere, "other_screen");
  for (const tv of ["reception", "vestibule"]) assert.equal(on(tv, before, { refused: ["reception"] }).codeWhere, "none", tv);
  assert.deepEqual([on("reception", after, { refused: ["reception"] })].map((c) => [c.code, c.codeWhere]), [[null, "other_screen"]]);
});
