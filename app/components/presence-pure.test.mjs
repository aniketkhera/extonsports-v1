/* The unbooked-court takeover on the site, 2026-12-12 (presence-pure.ts and friends).
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node:test on the .ts sources directly)

   Why committed: every way of breaking this passes tsc, and the failure is on a wall in
   front of paying customers. Read a malformed answer as "on" and a TV accuses a booked group;
   hold a stale "on" through a 429 and it keeps accusing after the platform stopped; lose the
   back-hold and firetv-keeper's reopen loops the cricket TV between the site and the box. The
   owner's rule is fail quiet: anything but a fresh, well-formed answer is the normal page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* The sources import extensionless, the way the Next bundler resolves (screen-pure.test.mjs). */
registerHooks({
  resolve(specifier, context, nextResolve) {
    let r;
    try {
      r = nextResolve(specifier, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(specifier)) throw err;
      r = nextResolve(specifier + (/^\.{1,2}\//.test(specifier) ? ".ts" : ".js"), context);
    }
    /* Each viewer-key instance (?a, ?b, ...) gets its own screen-key too: readKey is memoised
       per document load, and each case below is a different "document". */
    const q = context.parentURL && /viewer-key\.ts(\?[a-z])$/.exec(context.parentURL);
    return q && /screen-key/.test(specifier) ? { ...r, url: r.url + q[1] } : r;
  },
});

const P = await import("./presence-pure.ts");
const F = await import("./presence-fixtures.ts");

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(APP, "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const B1 = "966f0e16-352d-4d08-9ab2-7bd89f3e6026";
const B2 = "94c9d73e-4e4f-4673-8ba6-02d7b80f60c2";
const B3 = "be58cf03-6fa8-4539-a323-be7008c44b85";
const NOW = "2026-12-12T20:05:00.000Z";
const NOW_MS = Date.parse(NOW);

/** The contract's own example (orangish-app docs/court-presence.md C4), as a fresh copy. */
function example(over = {}) {
  return {
    v: 1, server_now: NOW, as: "tv", page: "badminton", mode: "on", fresh: true, shadow: false,
    sports: {
      badminton: {
        view: "layout_b", banner: "not_booked", thanks_until: null,
        courts: [
          { court_id: B1, label: "BADMINTON 1", n: 1, display: "card" },
          { court_id: B2, label: "BADMINTON 2", n: 2, display: "live", alert: true, reason: "not_booked", ended_at: null, snapshot: false },
          { court_id: B3, label: "BADMINTON 3", n: 3, display: "live", alert: false, reason: null, ended_at: null, snapshot: false },
        ],
      },
    },
    handoff: true, snapshots: false,
    ...over,
  };
}
const court = (body, i) => body.sports.badminton.courts[i];

/* ── The parser ─────────────────────────────────────────────────────────── */

test("the contract's example parses: three courts in numeric order, one card, two live", () => {
  const p = P.parsePresence(example(), "badminton", "tv");
  assert.ok(p);
  assert.equal(p.handoff, true);
  const b = p.sports.badminton;
  assert.equal(b.view, "layout_b");
  assert.equal(b.banner, "not_booked");
  assert.deepEqual(b.courts.map((c) => [c.label, c.display, c.alert ?? null]), [
    ["BADMINTON 1", "card", null], ["BADMINTON 2", "live", true], ["BADMINTON 3", "live", false],
  ]);
});

test("courts are drawn in numeric order whatever order they arrive in", () => {
  const body = example();
  body.sports.badminton.courts.reverse();
  const p = P.parsePresence(body, "badminton", "tv");
  assert.deepEqual(p.sports.badminton.courts.map((c) => c.n), [1, 2, 3]);
});

test("anything that is not exactly the contract is a miss (null), never an 'on'", () => {
  const bad = [
    ["not an object", null],
    ["v 2", example({ v: 2 })],
    ["answer for a viewer", example({ as: "viewer" })],
    ["answer for another page", example({ page: "cricket" })],
    ["unknown mode", example({ mode: "yes" })],
    ["fresh not boolean", example({ fresh: "true" })],
    ["handoff not boolean", example({ handoff: 1 })],
    ["bad server_now", example({ server_now: "yesterday" })],
    ["no sports", example({ sports: null })],
    ["missing the page's sport", example({ sports: { cricket: { view: "normal" } } })],
    ["a TV told shadow", example({ shadow: true })],
    ["a TV told snapshots", example({ snapshots: true })],
  ];
  for (const [why, body] of bad) assert.equal(P.parsePresence(body, "badminton", "tv"), null, why);

  const mutate = (fn) => { const b = example(); fn(b); return P.parsePresence(b, "badminton", "tv"); };
  assert.equal(mutate((b) => { b.sports.badminton.view = "layout_c"; }), null, "unknown view");
  assert.equal(mutate((b) => { b.sports.badminton.banner = "angry"; }), null, "unknown banner");
  assert.equal(mutate((b) => { b.sports.badminton.courts = []; }), null, "layout B with no courts");
  assert.equal(mutate((b) => { court(b, 1).court_id = "ROOM-2"; }), null, "court id not a uuid");
  assert.equal(mutate((b) => { court(b, 1).court_id = B2.toUpperCase(); }), null, "court id not lower case");
  assert.equal(mutate((b) => { court(b, 2).court_id = B2; }), null, "a court twice");
  assert.equal(mutate((b) => { court(b, 1).display = "video"; }), null, "unknown display");
  assert.equal(mutate((b) => { court(b, 1).reason = null; }), null, "alerting with no reason");
  assert.equal(mutate((b) => { court(b, 2).reason = "not_booked"; }), null, "a reason on a quiet court");
  assert.equal(mutate((b) => { court(b, 1).reason = "overstay"; }), null, "an overstay with no end");
  assert.equal(mutate((b) => { court(b, 1).ended_at = NOW; }), null, "an end on a court that is not an overstay");
  assert.equal(mutate((b) => { court(b, 1).snapshot = true; }), null, "a TV is never offered a picture");
  assert.equal(mutate((b) => { court(b, 1).alert = false; court(b, 1).reason = null; }), null, "layout B that alerts on nothing");
  assert.equal(mutate((b) => { court(b, 1).n = 2.5; }), null, "a court number that is not an integer");
});

test("unknown extra keys are ignored, not fatal", () => {
  const b = example({ extra: { anything: 1 } });
  court(b, 1).future_field = "x";
  assert.ok(P.parsePresence(b, "badminton", "tv"));
});

test("stale, off, or (for a TV) not 'on': every sport normal, no hand-off", () => {
  for (const over of [{ fresh: false }, { mode: "off" }, { mode: "shadow" }]) {
    const p = P.parsePresence(example(over), "badminton", "tv");
    assert.ok(p, JSON.stringify(over));
    assert.deepEqual(p.sports.badminton, { view: "normal" }, JSON.stringify(over));
    assert.equal(p.handoff, false, JSON.stringify(over));
  }
});

test("the viewer sees shadow; never a hand-off; snapshots only on alerting courts", () => {
  const b = example({ as: "viewer", mode: "shadow", shadow: true, handoff: true, snapshots: true, paused: [{ sport: null, until: "2026-12-12T21:00:00.000Z" }, { sport: "squash", until: NOW }],
    owner: { report_age_s: 7, courts: [{ court_id: B2, label: "BADMINTON 2", sport: "badminton", state: "showing", state_s: 214, readable: true, persons: 3, empty_s: 0, watch: true }, { court_id: "x" }] } });
  court(b, 1).snapshot = true;
  const p = P.parsePresence(b, "badminton", "viewer");
  assert.ok(p);
  assert.equal(p.shadow, true);
  assert.equal(p.handoff, false);
  assert.equal(p.snapshots, true);
  assert.equal(p.sports.badminton.courts[1].snapshot, true);
  assert.equal(p.sports.badminton.courts[2].snapshot, false);
  assert.deepEqual(p.paused, [{ sport: null, untilMs: Date.parse("2026-12-12T21:00:00.000Z") }], "a pause for an unknown sport is dropped");
  assert.equal(p.owner.courts.length, 1, "a bad owner entry is dropped, not the answer");
  assert.equal(P.ownerLine(p.owner.courts[0]), "Court 2: 3 people, 3:34 in showing");
});

test("Python's isoformat (an offset, microseconds) is accepted as the contract allows", () => {
  assert.equal(P.instantMs("2026-12-12T20:05:00.123456+00:00"), Date.parse("2026-12-12T20:05:00.123Z"));
  assert.equal(P.instantMs("2026-12-12T15:05:00-05:00"), NOW_MS);
  for (const bad of ["2026-12-12", "2026-12-12 20:05:00Z", "soon", 1765569900000, null]) assert.equal(P.instantMs(bad), null, String(bad));
});

test("the thank-you face lasts the SERVER's thanks_until - server_now, on the TV's monotonic clock", () => {
  const ty = (until) => example({ sports: { badminton: { view: "thank_you", banner: null, thanks_until: until } } });
  // The TV's own wall clock plays no part: only the answer's two instants and elapsed time.
  const p = P.parsePresence(ty("2026-12-12T20:05:12.000Z"), "badminton", "tv");
  assert.deepEqual(p.sports.badminton, { view: "thank_you", leftMs: 12_000 });
  assert.deepEqual(P.drawnSport(p, "badminton", 1000, 1000 + 11_999), { view: "thank_you" });
  assert.deepEqual(P.drawnSport(p, "badminton", 1000, 1000 + 12_000), { view: "normal" });
  // Already over by the server's clock: normal.
  assert.deepEqual(P.parsePresence(ty("2026-12-12T20:04:59.000Z"), "badminton", "tv").sports.badminton, { view: "normal" });
  // A thank-you that claims a minute is not believed past THANKS_MAX_MS.
  assert.equal(P.parsePresence(ty("2026-12-12T20:06:00.000Z"), "badminton", "tv").sports.badminton.leftMs, P.THANKS_MAX_MS);
});

/* ── Two strikes, fail closed ───────────────────────────────────────────── */

test("one miss keeps the last good answer; two in a row mean normal; a 429 or 401 is normal at once", () => {
  const ok = { kind: "ok", presence: P.parsePresence(example(), "badminton", "tv") };
  const hold = P.holdMs(P.POLL_MS);
  let s = P.nextPoll(P.NO_POLL, ok, 100);
  assert.ok(P.currentPresence(s, 100, hold));
  s = P.nextPoll(s, { kind: "miss" }, 10_100);
  assert.ok(P.currentPresence(s, 10_100, hold), "one dropped request on club Wi-Fi is not evidence");
  s = P.nextPoll(s, { kind: "miss" }, 20_100);
  assert.equal(P.currentPresence(s, 20_100, hold), null, "two misses: normal");

  let q = P.nextPoll(P.NO_POLL, ok, 100);
  q = P.nextPoll(q, { kind: "quiet" }, 10_100);
  assert.equal(P.currentPresence(q, 10_100, hold), null, "429: never a stale on");

  // A good answer resets the count.
  let r = P.nextPoll(P.NO_POLL, ok, 0);
  r = P.nextPoll(r, { kind: "miss" }, 10_000);
  r = P.nextPoll(r, ok, 20_000);
  r = P.nextPoll(r, { kind: "miss" }, 30_000);
  assert.ok(P.currentPresence(r, 30_000, hold));
});

test("no answer stands longer than holdMs, whatever the misses say", () => {
  const ok = { kind: "ok", presence: P.parsePresence(example(), "badminton", "tv") };
  const hold = P.holdMs(P.POLL_MS);
  assert.equal(hold, 25_000);
  assert.equal(P.holdMs(P.EMBED_POLL_MS), 15_000);
  const s = P.nextPoll(P.NO_POLL, ok, 0);
  assert.ok(P.currentPresence(s, hold, hold));
  assert.equal(P.currentPresence(s, hold + 1, hold), null);
  assert.equal(P.currentPresence(s, -1, hold), null, "a clock that ran backwards is not trusted");
  assert.equal(P.nextChangeMs(s, 0, hold), hold + 5);
});

/* ── The hand-off and its holds ─────────────────────────────────────────── */

test("the hand-off URL carries the launch tag in the query and the key in the fragment", () => {
  assert.equal(P.unbookedHandoffUrl("cricket", "KEY", "1793803508963"), "http://10.1.10.124:8091/tv/unbooked/cricket?k=1793803508963#k=KEY");
  assert.equal(P.unbookedHandoffUrl("reception", "KEY", null), "http://10.1.10.124:8091/tv/unbooked/reception#k=KEY");
});

test("the back-hold is two minutes and its own key, separate from replay's", async () => {
  const R = await import("./replay-handoff-pure.ts");
  assert.equal(P.UNBOOKED_BACK_HOLD_MS, 120_000);
  assert.equal(P.UNBOOKED_BACK_KEY, "exton-unbooked-back-at");
  assert.notEqual(P.UNBOOKED_BACK_KEY, "exton-replay-back-at");
  assert.notEqual(P.UNBOOKED_BOX, R.REPLAY_BOX);
  const t = 1_800_000_000_000;
  assert.equal(P.handoffBlocked(t, t - 119_000, []), "back-hold");
  assert.equal(P.handoffBlocked(t, t - 121_000, []), null);
  assert.equal(P.handoffBlocked(t, t + 30_000, []), "back-hold", "a TV clock set back a little still holds");
  assert.equal(P.handoffBlocked(t, null, []), null);
});

test("a keeper reopen cannot loop: a third hand-off in 10 minutes needs a clean ?unbooked=back first", () => {
  const t = 1_800_000_000_000;
  let log = [];
  assert.equal(P.handoffBlocked(t, null, log), null);
  log = P.noteHandoff(log, t);                              // 1st, then firetv-keeper reopens: no ?unbooked=back
  assert.equal(P.handoffBlocked(t + 60_000, null, log), null, "one re-hand-off after an unclean return is allowed (tv-keeper's hourly reload)");
  log = P.noteHandoff(log, t + 60_000);                     // 2nd, reopened again
  assert.equal(P.handoffBlocked(t + 120_000, null, log), "loop");
  assert.equal(P.handoffBlocked(t + 9 * 60_000, null, log), "loop");
  assert.equal(P.handoffBlocked(t + 60_000 + 10 * 60_000, null, log), null, "the window passes");
  // The shell sends it back cleanly: the hold applies, then it may go again.
  const back = P.noteBack(log);
  assert.equal(back[back.length - 1].back, true);
  assert.equal(P.handoffBlocked(t + 120_000, t + 110_000, back), "back-hold");
  assert.equal(P.handoffBlocked(t + 240_000, t + 110_000, back), null);
});

test("the stored log is read defensively", () => {
  const t = 1_800_000_000_000;
  assert.deepEqual(P.parseHandoffLog(null, t), []);
  assert.deepEqual(P.parseHandoffLog("{nope", t), []);
  assert.deepEqual(P.parseHandoffLog('{"at":1}', t), []);
  const raw = JSON.stringify([{ at: t - 1000, back: false }, { at: "x", back: true }, { at: t - 11 * 60_000, back: false }, { at: t - 5000, back: true }, null]);
  assert.deepEqual(P.parseHandoffLog(raw, t), [{ at: t - 5000, back: true }, { at: t - 1000, back: false }]);
  const many = JSON.stringify(Array.from({ length: 30 }, (_, i) => ({ at: t - i * 1000, back: false })));
  assert.equal(P.parseHandoffLog(many, t).length, 10);
});

/* ── The viewer token ───────────────────────────────────────────────────── */

const KEY = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcde";
const VTOK = "ZyXwVuTsRqPoNmLkJiHgFeDcBa9876543210-_edcba";

test("#v= is the viewer token; #k= never is", () => {
  assert.equal(P.viewerFromHash(`#v=${VTOK}`), VTOK);
  assert.equal(P.viewerFromHash(`#k=${KEY}&v=${VTOK}`), VTOK);
  assert.equal(P.viewerFromHash(`#k=${KEY}`), null);
  assert.equal(P.viewerFromHash(`#v=${VTOK.slice(1)}`), null, "42 chars");
  assert.equal(P.viewerFromHash(`#v=${VTOK}x`), null, "44 chars");
  assert.equal(P.hashWithoutViewer(`#v=${VTOK}`), "");
  assert.equal(P.hashWithoutViewer(`#a=1&v=${VTOK}`), "#a=1");
});

/* ── Embed mode ─────────────────────────────────────────────────────────── */

test("embed mode is ?embed=box AND framed; either alone is the normal page", () => {
  assert.equal(P.isBoxEmbedFrom("?embed=box", true), true);
  assert.equal(P.isBoxEmbedFrom("?embed=box&presenceFixture=x", true), true);
  assert.equal(P.isBoxEmbedFrom("?embed=box", false), false);
  assert.equal(P.isBoxEmbedFrom("", true), false);
  assert.equal(P.isBoxEmbedFrom("?embed=1", true), false);
});

test("preview-only things never run on production or on the club's hostnames", () => {
  assert.equal(P.previewAllowed("production", "extonsports-v1-git-x.vercel.app"), false);
  assert.equal(P.previewAllowed(undefined, "www.extonsports.com"), false);
  assert.equal(P.previewAllowed("preview", "extonsports.com"), false);
  assert.equal(P.previewAllowed("preview", "extonsports-v1-git-x.vercel.app"), true);
  assert.equal(P.previewAllowed(undefined, "localhost"), true);
});

test("tiles go only to the box's origin, plus a dev origin on a preview", () => {
  assert.deepEqual(P.shellOrigins(undefined, false), ["http://10.1.10.124:8091"]);
  assert.deepEqual(P.shellOrigins("http://127.0.0.1:8099", false), ["http://10.1.10.124:8091"], "never on production");
  assert.deepEqual(P.shellOrigins("http://127.0.0.1:8099", true), ["http://10.1.10.124:8091", "http://127.0.0.1:8099"]);
  assert.deepEqual(P.shellOrigins("*", true), ["http://10.1.10.124:8091"], "never a wildcard");
  assert.deepEqual(P.shellOrigins("javascript:alert(1)", true), ["http://10.1.10.124:8091"]);
});

test("the messages are versioned objects with exactly the contract's fields", () => {
  assert.deepEqual(P.readyMessage("badminton"), { type: "esc-ready", v: 1, page: "badminton" });
  const m = P.tilesMessage(7, "reception", "layout_b", [
    { court_id: B2, x: 10.4, y: 20.6, w: 300.5, h: 200.49 },
    { court_id: "not-a-court", x: 0, y: 0, w: 10, h: 10 },
    { court_id: B3, x: 0, y: 0, w: 0, h: 10 },
  ]);
  assert.deepEqual(m, { type: "esc-tiles", v: 1, seq: 7, page: "reception", view: "layout_b", tiles: [{ court_id: B2, x: 10, y: 21, w: 301, h: 200 }] });
  assert.deepEqual(P.tilesMessage(8, "cricket", "normal", []).tiles, [], "zero tiles is a valid liveness tick");
});

/* ── The words ─────────────────────────────────────────────────────────── */

test("the banner says what the owner approved, per sport and case", () => {
  const live = (n, reason, endedAtMs = null) => ({ courtId: B2, label: `X ${n}`, n, display: "live", alert: !!reason, reason, endedAtMs, snapshot: false });
  const eight = Date.parse("2026-12-14T01:00:00.000Z"); // 8:00 PM in New York
  const nb = P.bannerCopy("badminton", "not_booked", [live(2, "not_booked")]);
  assert.equal(nb.main, "These courts aren’t booked right now");
  assert.equal(`${nb.sub.text}${nb.sub.accent}${nb.sub.tail}`, "Please book before you play: front desk, extonsports.com, or scan the code");
  assert.equal(P.bannerCopy("cricket", "not_booked", []).main, "These lanes aren’t booked right now");
  const one = P.bannerCopy("cricket", "overstay", [live(2, "overstay", eight)]);
  assert.equal(one.main, "Lane 2’s time ended at 8:00 PM");
  assert.equal(one.sub.text, "Please finish up and clear the lane. Thank you!");
  assert.equal(P.bannerCopy("badminton", "overstay", [live(2, "overstay", eight)]).main, "Court 2’s time ended at 8:00 PM");
  assert.equal(P.bannerCopy("badminton", "overstay", [live(2, "overstay", eight)]).sub.text, "Please finish up and clear the court. Thank you!");
  const two = P.bannerCopy("cricket", "overstay", [live(1, "overstay", eight), live(2, "overstay", eight)]);
  assert.equal(two.main, "These lanes’ time has ended");
  assert.equal(two.sub.text, "Please finish up and clear the lanes. Thank you!");
  assert.equal(P.bannerCopy("badminton", "overstay", [live(1, "overstay", eight), live(3, "overstay", eight)]).main, "These courts’ time has ended");
  const mixed = P.bannerCopy("badminton", "mixed", []);
  assert.equal(mixed.main, "More courts are in use than are booked right now");
  assert.equal(`${mixed.sub.text}${mixed.sub.accent}${mixed.sub.tail}`, "If you haven’t booked, please book: front desk, extonsports.com, or scan the code");
  assert.equal(P.bannerCopy("cricket", "mixed", []).main, "More lanes are in use than are booked right now");
  assert.equal(P.THANKS_MAIN + " " + P.THANKS_SUB, "THANK YOU for respecting your time slot");
});

test("the chip: glowing where people are, static on an empty court, TIME ENDED on an overstay", () => {
  const eight = Date.parse("2026-12-14T01:00:00.000Z");
  assert.deepEqual(P.chipFace({ alert: true, reason: "not_booked", endedAtMs: null }), { text: "NOT BOOKED", glow: true });
  assert.deepEqual(P.chipFace({ alert: false, reason: null, endedAtMs: null }), { text: "NOT BOOKED", glow: false });
  assert.deepEqual(P.chipFace({ alert: true, reason: "overstay", endedAtMs: eight }), { text: "TIME ENDED 8:00 PM", glow: true });
  assert.equal(P.endedClock(Date.parse("2026-07-04T00:30:00.000Z")), "8:30 PM", "summer time too");
  assert.equal(P.tileTitle("badminton", { n: 2, label: "BADMINTON 2" }), "BADMINTON 2");
  assert.equal(P.tileTitle("cricket", { n: 2, label: "CRICKET 2" }), "LANE 2");
});

/** Every .ts/.tsx under app/ that the takeover added or draws through. */
const TAKEOVER = [
  "app/components/presence-pure.ts", "app/components/presence-fixtures.ts", "app/components/PresenceProvider.tsx",
  "app/components/UnbookedHandoff.tsx", "app/components/useCourtPresence.ts", "app/components/embed.ts", "app/components/viewer-key.ts",
  "app/reception/UnbookedCourts.tsx", "app/reception/MediaTile.tsx",
];

/** Code only: comments may discuss a rule ("never the word ..."); only what can be drawn counts.
 *  `//` is a comment only at a line's start or after a space, so "https://" survives. */
const codeOnly = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
/** Arrows, as code points (U+2190-21FF arrows, U+2794-27BF dingbat arrows, U+2B00-2BFF). */
const ARROW = /[\u{2190}-\u{21FF}\u{2794}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

test("no arrow glyphs and never the word 'infraction' anywhere the takeover draws", () => {
  for (const rel of TAKEOVER) {
    const code = codeOnly(read(rel));
    assert.doesNotMatch(code, ARROW, `${rel}: an arrow glyph`);
    assert.doesNotMatch(code, /infraction/i, `${rel}: "infraction"`);
  }
  // And none in any words the takeover can put on a screen, whatever their inputs.
  const live = (n, reason, endedAtMs = null) => ({ courtId: B2, label: `X ${n}`, n, display: "live", alert: !!reason, reason, endedAtMs, snapshot: false });
  for (const sport of ["badminton", "cricket"]) {
    for (const banner of ["not_booked", "overstay", "mixed"]) {
      for (const courts of [[live(2, "overstay", NOW_MS)], [live(1, "overstay", NOW_MS), live(2, "overstay", NOW_MS)], [live(2, "not_booked")]]) {
        const c = P.bannerCopy(sport, banner, courts);
        const all = [c.main, c.sub.text, c.sub.accent ?? "", c.sub.tail ?? "", ...courts.map((x) => P.chipFace(x).text)].join(" ");
        assert.doesNotMatch(all, ARROW);
        assert.doesNotMatch(all, /infraction/i);
      }
    }
  }
});

test("'No camera on booked courts' is said nowhere: the club records continuously", () => {
  const walk = (dir, out = []) => {
    for (const n of readdirSync(dir)) {
      const f = path.join(dir, n);
      if (statSync(f).isDirectory()) walk(f, out);
      else if (/\.(tsx?|mjs|css)$/.test(n) && !/\.test\./.test(n)) out.push(f);
    }
    return out;
  };
  for (const f of walk(APP)) assert.doesNotMatch(codeOnly(readFileSync(f, "utf8")), /no camera on booked/i, f);
});

/* ── Fixtures ───────────────────────────────────────────────────────────── */

test("every fixture is a well-formed answer, for a TV and for the viewer, on every page", () => {
  const t = Date.parse("2026-12-12T18:11:00.000Z");
  for (const name of F.fixtureNames()) {
    for (const page of P.PRESENCE_PAGES) {
      for (const as of ["tv", "viewer"]) {
        const body = F.fixtureBody(name, page, as, t);
        assert.ok(P.parsePresence(body, page, as), `${name} on ${page} as ${as}`);
      }
    }
  }
  assert.equal(F.fixtureBody("no-such-fixture", "badminton", "tv", t), null);
  // The mock-up: Badminton 1 booked, 2 and 3 live and alerting.
  const m = P.parsePresence(F.fixtureBody("badminton-b2-b3", "badminton", "tv", t), "badminton", "tv").sports.badminton;
  assert.deepEqual(m.courts.map((c) => (c.display === "card" ? "card" : c.alert ? "alert" : "empty")), ["card", "alert", "alert"]);
  // Stale and off draw normal, like the real thing.
  for (const name of ["stale", "off"]) {
    assert.deepEqual(P.parsePresence(F.fixtureBody(name, "badminton", "tv", t), "badminton", "tv").sports.badminton, { view: "normal" }, name);
  }
  // The overstay names the top of the hour 8 minutes ago.
  const o = P.parsePresence(F.fixtureBody("cricket-overstay-lane2", "cricket", "tv", t), "cricket", "tv").sports.cricket;
  assert.equal(P.bannerCopy("cricket", o.banner, o.courts).main, "Lane 2’s time ended at 1:03 PM");
});

test("fixtures are only read where previews are allowed", () => {
  const src = read("app/components/useCourtPresence.ts");
  assert.match(src, /if \(onPreview\(\)\) \{[\s\S]*?presenceFixture/, "the fixture parameter is read only inside onPreview()");
  const embed = read("app/components/embed.ts");
  assert.match(embed, /previewAllowed\(process\.env\.NEXT_PUBLIC_VERCEL_ENV, window\.location\.hostname\)/);
});

/* ── Palette, band, wiring ──────────────────────────────────────────────── */

test("the chip's CSS reds are tv-palette's NB_DIM and NB_HOT", async () => {
  const T = await import("./tv-palette.ts");
  const css = read("app/reception/unbooked.module.css");
  assert.equal(T.NB_DIM, "#B8261F");
  assert.equal(T.NB_HOT, "#FF3B30");
  assert.match(css, new RegExp(`from \\{\\s*background-color: ${T.NB_DIM};`));
  assert.match(css, new RegExp(`to \\{\\s*background-color: ${T.NB_HOT};`));
  assert.match(css, /animation: nb-glow 1\.6s ease-in-out infinite alternate;/);
});

test("the band keeps the booking code, steadily, while layout B is drawn; the extend panel still wins", async () => {
  const { bandFace, bandCode, BAND_ROTATE_MS } = await import("../board/band-face.ts");
  const T = 1_800_000_000_000 - (1_800_000_000_000 % (2 * BAND_ROTATE_MS));
  for (let s = 0; s < 60; s++) {
    assert.equal(bandFace(T + s * 1000, false, true), "book");
    assert.equal(bandCode(T + s * 1000, false, true), true, "never the 1.5 s gap either");
  }
  assert.equal(bandCode(T + 1000, true, true), false, "with the panel up, no code at all");
  assert.equal(bandFace(T + BAND_ROTATE_MS, false), "music", "unpinned, the rotation is as before");
});

test("only the reception, badminton and cricket TVs ask; every other screen asks nothing", async () => {
  assert.equal(P.presencePageOf("reception"), "reception");
  assert.equal(P.presencePageOf("badminton"), "badminton");
  assert.equal(P.presencePageOf("cricket"), "cricket");
  for (const id of ["vestibule", "outside", "exit", "board"]) assert.equal(P.presencePageOf(id), null, id);
  assert.equal(P.presenceSportOf("Badminton"), "badminton");
  assert.equal(P.presenceSportOf("Squash"), null);
});

test("the hand-off is a top-level, keyed, TV-only navigation behind the platform flag, the drawn board and the holds", () => {
  const src = read("app/components/UnbookedHandoff.tsx").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(src, /presence\.source === "tv" && presence\.handoff && drawn/);
  assert.match(src, /if \(!ready \|\| isFramed\(\) \|\| isBoxEmbed\(\)\) return;/);
  assert.match(src, /handoffBlocked\(now, hold\.backAt, log\)/);
  assert.match(src, /UNBOOKED_BACK_KEY/);
  assert.doesNotMatch(src, /exton-replay-back-at/);
  assert.doesNotMatch(src, /readViewerKey/, "a viewer token never moves anything");
});

test("under embed: no heartbeat, no Silk full screen, no replay hand-off", () => {
  assert.match(read("app/components/useScreenHeartbeat.ts"), /if \(isBoxEmbed\(\)\) return;/);
  assert.match(read("app/components/SilkFullscreen.tsx"), /if \(isBoxEmbed\(\)\) return;/);
  assert.match(read("app/components/ReplayHandoff.tsx"), /if \(isFramed\(\)\) return;/);
});

test("the TV routes can be framed by the box shell: no X-Frame-Options or frame-ancestors added", () => {
  const cfg = read("next.config.ts");
  assert.doesNotMatch(cfg, /X-Frame-Options/i);
  assert.doesNotMatch(cfg, /frame-ancestors/i);
});

/* ── viewer-key.ts: a TV wins ───────────────────────────────────────────────
   Last: each case installs a global window and imports its own module instance. */
function stubWindow(hash, stored = {}) {
  const store = { ...stored };
  const replaced = [];
  const location = { hash, pathname: "/reception", search: "?k=1760753163885" };
  globalThis.window = {
    location,
    history: {
      replaceState(_s, _t, url) {
        replaced.push(url);
        const u = new URL(url, "https://www.extonsports.com");
        location.hash = u.hash; location.pathname = u.pathname; location.search = u.search;
      },
    },
    localStorage: {
      setItem(k, v) { store[k] = String(v); },
      getItem(k) { return k in store ? store[k] : null; },
      removeItem(k) { delete store[k]; },
    },
  };
  return { store, replaced, location };
}

test("viewer-key: #v= is kept under exton-viewer-key, never exton-board-key, and wiped from the URL", async () => {
  const w = stubWindow(`#v=${VTOK}`);
  try {
    const V = await import("./viewer-key.ts?a");
    assert.equal(V.readViewerKey(), VTOK);
    assert.equal(w.store["exton-viewer-key"], VTOK);
    assert.equal(w.store["exton-board-key"], undefined);
    assert.equal(w.location.hash, "");
    assert.equal(w.location.search, "?k=1760753163885", "the launch tag survives");
    V.dropViewerKey();
    assert.equal(V.readViewerKey(), null);
    assert.equal(w.store["exton-viewer-key"], undefined);
  } finally {
    delete globalThis.window;
  }
});

test("viewer-key: a device with a TV key is a TV; its viewer token is ignored and not stored", async () => {
  const w = stubWindow("", { "exton-board-key": KEY, "exton-viewer-key": VTOK });
  try {
    const V = await import("./viewer-key.ts?b");
    assert.equal(V.readViewerKey(), null);
  } finally {
    delete globalThis.window;
  }
  const w2 = stubWindow(`#k=${KEY}&v=${VTOK}`);
  try {
    const V = await import("./viewer-key.ts?c");
    assert.equal(V.readViewerKey(), null);
    assert.equal(w2.store["exton-viewer-key"], undefined, "not stored");
    assert.equal(w2.location.hash, "", "both wiped from the address bar");
  } finally {
    delete globalThis.window;
  }
  void w;
});
