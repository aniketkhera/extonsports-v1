/* THE UNBOOKED-COURT TAKEOVER, THE PURE HALF (2026-12-12).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, 12 Dec 2026: when people play on a badminton court or cricket lane that nobody
   booked, the sport's TV (and the reception TV's box for that sport) shows every court in
   numeric order with "These courts aren't booked right now", live pictures of the courts
   that are not booked, and a red glowing NOT BOOKED chip where the people are. Booked
   courts show their booking and NO picture. When the court has been empty for 60 s, a
   thank-you, then back to normal.

   THE PLATFORM IS THE ONLY JUDGE OF "BOOKED". The club's N95 counts people (orangish-cameras
   court-watch); app.orangish.io re-checks every claim against court_occupancy on each read
   and answers GET /api/public/court-presence?page=… per page (orangish-app
   docs/court-presence.md C4 is the contract, and the shapes below copy it). This site only
   draws what that answer says, and draws the NORMAL page on anything else.

   ⛔ FAIL QUIET (design D8, the owner's rule: never accuse on missing data):
     · a reply that is not exactly the contract's shape is a MISS (parsePresence: null);
     · two misses in a row (a non-200, a network error, a bad shape) mean normal; one keeps
       the last good answer for one more poll, never longer than holdMs (LiveBand's two
       strikes: one dropped request on club Wi-Fi is not evidence);
     · a 429 or a 401 means normal AT ONCE, never a stale "on";
     · fresh:false, mode off, or a TV reply whose mode is not "on": every sport normal;
     · the thank-you face ends at the server's thanks_until, measured as a duration from the
       server's own server_now, never against the TV's clock alone.

   WHO ASKS. A paired TV with its board key (Authorization: Bearer); the owner's own browser
   with a short-lived viewer token (#v=, Authorization: Viewer); NOBODY else. The public
   pages are exactly what they were (override 10: no public status in v1).

   Pure, and run directly by node --test (presence-pure.test.mjs). */

export type PresencePage = "badminton" | "cricket" | "reception";
export type PresenceSport = "badminton" | "cricket";
export type PresenceAs = "tv" | "viewer";
export type PresenceMode = "off" | "shadow" | "on";
export type Banner = "not_booked" | "overstay" | "mixed";
export type Reason = "not_booked" | "overstay";

export const PRESENCE_PAGES: readonly PresencePage[] = ["badminton", "cricket", "reception"];

/** The sports each page draws (C4 `sports`): reception has both boxes. */
export const PAGE_SPORTS: Record<PresencePage, readonly PresenceSport[]> = {
  badminton: ["badminton"],
  cricket: ["cricket"],
  reception: ["badminton", "cricket"],
};

/** The feed's sport word ("Badminton") for the platform's ("badminton"). */
export const FEED_SPORT: Record<PresenceSport, "Badminton" | "Cricket"> = { badminton: "Badminton", cricket: "Cricket" };

/** The platform's sport for a feed sport ("Badminton"), or null (squash has no takeover). */
export function presenceSportOf(feedSport: string): PresenceSport | null {
  return feedSport === "Badminton" ? "badminton" : feedSport === "Cricket" ? "cricket" : null;
}

/** Which presence page a TV asks for, by the TV (tv-screens.ts id), not by what it shows:
 *  the reception, badminton and cricket sets. Every other TV asks nothing. */
export function presencePageOf(tvId: string): PresencePage | null {
  return (PRESENCE_PAGES as readonly string[]).includes(tvId) ? (tvId as PresencePage) : null;
}

/** The platform. Same constant as screen-key.ts PLATFORM; kept here so this file stays pure. */
export const PRESENCE_PLATFORM = "https://app.orangish.io";

export function presenceUrl(platform: string, page: PresencePage): string {
  return `${platform}/api/public/court-presence?page=${page}`;
}

export function snapshotUrl(platform: string, courtId: string): string {
  return `${platform}/api/public/court-presence/snapshot?court=${courtId}`;
}

/** The poll: every 10 s, every 5 s inside the box shell (so the 15 s thank-you is seen). */
export const POLL_MS = 10_000;
export const EMBED_POLL_MS = 5_000;
/** How long one good answer may stand with no newer one: one missed poll and a little. */
export const holdMs = (pollMs: number): number => 2 * pollMs + 5_000;
/** The thank-you is 15 s on the platform (THANKS_S); anything longer is not believed. */
export const THANKS_MAX_MS = 30_000;
/** The owner's snapshots refresh this often while the tab is visible (C5). */
export const SNAPSHOT_EVERY_MS = 4_000;

// ── The answer (C4), strictly ─────────────────────────────────────────────

export type CardCourt = { courtId: string; label: string; n: number | null; display: "card" };
export type LiveCourt = {
  courtId: string; label: string; n: number | null; display: "live";
  /** People on it and no booking: the red glowing chip. False: the static chip. */
  alert: boolean;
  reason: Reason | null;
  /** Overstay only: the platform's own end of the court's last hold (epoch ms). */
  endedAtMs: number | null;
  /** Viewer only: the platform has a still of it (C5). Always false for a TV. */
  snapshot: boolean;
};
export type PresenceCourt = CardCourt | LiveCourt;

export type SportAnswer =
  | { view: "normal" }
  | { view: "layout_b"; banner: Banner; courts: PresenceCourt[] }
  /** `leftMs`: thanks_until minus the answer's own server_now (a server-clock duration). */
  | { view: "thank_you"; leftMs: number };

export type OwnerCourt = {
  courtId: string; label: string; sport: PresenceSport;
  state: string | null; stateS: number | null; readable: boolean | null;
  persons: number | null; emptyS: number | null; watch: boolean;
};

export type Presence = {
  as: PresenceAs;
  page: PresencePage;
  mode: PresenceMode;
  fresh: boolean;
  shadow: boolean;
  serverNowMs: number;
  sports: Partial<Record<PresenceSport, SportAnswer>>;
  handoff: boolean;
  snapshots: boolean;
  /** Viewer only (C4): active staff pauses; sport null = every sport. */
  paused: { sport: PresenceSport | null; untilMs: number }[];
  /** Viewer only, for tuning. */
  owner: { reportAgeS: number; courts: OwnerCourt[] } | null;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/** An instant as the contract writes it (ISO 8601, toISOString's or Python's isoformat). */
export function instantMs(v: unknown): number | null {
  if (typeof v !== "string" || v.length < 20 || v.length > 40) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/.test(v)) return null;
  const ms = Date.parse(v.replace(/(\.\d{3})\d+/, "$1"));
  return Number.isFinite(ms) ? ms : null;
}

function parseCourt(c: unknown, as: PresenceAs): PresenceCourt | null {
  if (!isObj(c)) return null;
  const { court_id: id, label, n, display } = c;
  if (typeof id !== "string" || !UUID_RE.test(id)) return null;
  if (typeof label !== "string" || !label.trim() || label.length > 40) return null;
  if (n !== null && !isInt(n, 0, 99)) return null;
  if (display === "card") return { courtId: id, label, n, display: "card" };
  if (display !== "live") return null;
  const { alert, reason, ended_at: ended, snapshot } = c;
  if (typeof alert !== "boolean" || typeof snapshot !== "boolean") return null;
  if (alert ? reason !== "not_booked" && reason !== "overstay" : reason !== null) return null;
  let endedAtMs: number | null = null;
  if (reason === "overstay") {
    endedAtMs = instantMs(ended);
    if (endedAtMs === null) return null; // an overstay always names its end
  } else if (ended !== null) return null;
  // A TV never gets pictures (C5 answers 403 to any Bearer request): a reply that says
  // otherwise is not the contract.
  if (as === "tv" && snapshot) return null;
  return { courtId: id, label, n, display: "live", alert, reason: reason as Reason | null, endedAtMs, snapshot: snapshot && alert };
}

/** Courts in numeric order ("CRICKET 2" before "CRICKET 3"); a court with no number last. */
export function byNumber(a: PresenceCourt, b: PresenceCourt): number {
  return (a.n ?? 999) - (b.n ?? 999) || a.label.localeCompare(b.label);
}

function parseSport(v: unknown, as: PresenceAs, serverNowMs: number): SportAnswer | null {
  if (!isObj(v)) return null;
  if (v.view === "normal") return { view: "normal" };
  if (v.view === "thank_you") {
    const until = instantMs(v.thanks_until);
    if (until === null) return null;
    const leftMs = until - serverNowMs;
    if (leftMs <= 0) return { view: "normal" };
    return { view: "thank_you", leftMs: Math.min(leftMs, THANKS_MAX_MS) };
  }
  if (v.view !== "layout_b") return null;
  if (v.banner !== "not_booked" && v.banner !== "overstay" && v.banner !== "mixed") return null;
  if (!Array.isArray(v.courts) || v.courts.length < 1 || v.courts.length > 12) return null;
  const courts: PresenceCourt[] = [];
  const seen = new Set<string>();
  for (const raw of v.courts) {
    const c = parseCourt(raw, as);
    if (!c || seen.has(c.courtId)) return null;
    seen.add(c.courtId);
    courts.push(c);
  }
  // Layout B is ALWAYS about at least one court with people on it (C7.3: #U > #E). One that
  // alerts on nothing is not the contract, and the quiet answer is the normal page.
  if (!courts.some((c) => c.display === "live" && c.alert)) return null;
  return { view: "layout_b", banner: v.banner, courts: courts.sort(byNumber) };
}

/** The C4 answer, checked field by field; null for anything that is not exactly it. `as` is
 *  who asked: a TV's answer must say "tv", the viewer's "viewer". Unknown extra keys are
 *  ignored. Views are forced to normal where the contract says they must be (stale, off, a
 *  TV whose club is not "on"), so nothing downstream has to remember those rules. */
export function parsePresence(body: unknown, page: PresencePage, as: PresenceAs): Presence | null {
  if (!isObj(body) || body.v !== 1 || body.as !== as || body.page !== page) return null;
  const { mode, fresh, shadow, handoff, snapshots } = body;
  if (mode !== "off" && mode !== "shadow" && mode !== "on") return null;
  if (typeof fresh !== "boolean" || typeof shadow !== "boolean" || typeof handoff !== "boolean" || typeof snapshots !== "boolean") return null;
  if (as === "tv" && (shadow || snapshots)) return null;
  const serverNowMs = instantMs(body.server_now);
  if (serverNowMs === null || !isObj(body.sports)) return null;
  const quiet = !fresh || mode === "off" || (as === "tv" && mode !== "on");
  const sports: Partial<Record<PresenceSport, SportAnswer>> = {};
  for (const s of PAGE_SPORTS[page]) {
    const a = parseSport(body.sports[s], as, serverNowMs);
    if (!a) return null;
    sports[s] = quiet ? { view: "normal" } : a;
  }
  const out: Presence = {
    as, page, mode, fresh, shadow: as === "viewer" && shadow, serverNowMs, sports,
    // Only a TV is ever handed over, and never on a quiet answer.
    handoff: as === "tv" && handoff && !quiet,
    snapshots: as === "viewer" && snapshots && !quiet,
    paused: [],
    owner: null,
  };
  if (as === "viewer") {
    if (Array.isArray(body.paused)) {
      for (const p of body.paused.slice(0, 4)) {
        if (!isObj(p)) continue;
        const untilMs = instantMs(p.until);
        if (untilMs !== null && (p.sport === null || p.sport === "badminton" || p.sport === "cricket")) out.paused.push({ sport: p.sport, untilMs });
      }
    }
    out.owner = parseOwner(body.owner);
  }
  return out;
}

/** The viewer's tuning block, leniently: a bad entry is dropped, never the whole answer. */
function parseOwner(v: unknown): Presence["owner"] {
  if (!isObj(v) || !isInt(v.report_age_s, 0, 1_000_000) || !Array.isArray(v.courts)) return null;
  const courts: OwnerCourt[] = [];
  for (const c of v.courts.slice(0, 12)) {
    if (!isObj(c) || typeof c.court_id !== "string" || !UUID_RE.test(c.court_id) || typeof c.label !== "string") continue;
    if (c.sport !== "badminton" && c.sport !== "cricket") continue;
    courts.push({
      courtId: c.court_id, label: c.label.slice(0, 40), sport: c.sport,
      state: typeof c.state === "string" ? c.state.slice(0, 12) : null,
      stateS: isInt(c.state_s, 0, 86_400) ? c.state_s : null,
      readable: typeof c.readable === "boolean" ? c.readable : null,
      persons: isInt(c.persons, 0, 20) ? c.persons : null,
      emptyS: isInt(c.empty_s, 0, 86_400) ? c.empty_s : null,
      watch: c.watch === true,
    });
  }
  return { reportAgeS: v.report_age_s, courts };
}

// ── Two strikes, fail closed ───────────────────────────────────────────────

/** `at` is the TV's MONOTONIC clock (performance.now()) when the answer arrived. */
export type PollState = { last: Presence | null; at: number; misses: number };
export const NO_POLL: PollState = { last: null, at: 0, misses: 0 };

export type PollOutcome =
  /** A 200 whose body is the contract. */
  | { kind: "ok"; presence: Presence }
  /** A non-200 (other than below), a network error or timeout, or a body that is not the
   *  contract: one is tolerated, two in a row mean normal. */
  | { kind: "miss" }
  /** A 429 or a 401: normal at once, never a stale "on". */
  | { kind: "quiet" };

export function nextPoll(s: PollState, o: PollOutcome, nowPerf: number): PollState {
  if (o.kind === "ok") return { last: o.presence, at: nowPerf, misses: 0 };
  if (o.kind === "quiet") return { last: null, at: nowPerf, misses: 0 };
  const misses = s.misses + 1;
  return misses >= 2 ? { last: null, at: nowPerf, misses } : { ...s, misses };
}

/** The answer to draw now, or null: none yet, two misses, or older than `hold`. */
export function currentPresence(s: PollState, nowPerf: number, hold: number): Presence | null {
  if (!s.last) return null;
  const age = nowPerf - s.at;
  return age >= 0 && age <= hold ? s.last : null;
}

export type DrawnSport =
  | { view: "normal" }
  | { view: "layout_b"; banner: Banner; courts: PresenceCourt[] }
  | { view: "thank_you" };

/** What a sport draws now: the answer's view, with the thank-you face ended once its
 *  server-clock duration has run on this TV's monotonic clock. */
export function drawnSport(p: Presence | null, sport: PresenceSport, at: number, nowPerf: number): DrawnSport {
  const a = p?.sports[sport];
  if (!a || a.view === "normal") return { view: "normal" };
  if (a.view === "thank_you") return nowPerf - at < a.leftMs ? { view: "thank_you" } : { view: "normal" };
  return { view: "layout_b", banner: a.banner, courts: a.courts };
}

/** When the drawn picture changes on its own (a thank-you ending, an answer ageing out),
 *  in ms from now; null if nothing is due. */
export function nextChangeMs(s: PollState, nowPerf: number, hold: number): number | null {
  if (!s.last) return null;
  const due: number[] = [s.at + hold - nowPerf];
  for (const a of Object.values(s.last.sports)) {
    if (a?.view === "thank_you") due.push(s.at + a.leftMs - nowPerf);
  }
  const next = Math.min(...due.filter((d) => d > 0));
  return Number.isFinite(next) ? Math.ceil(next) + 5 : null;
}

// ── The owner's viewer token (#v=) ─────────────────────────────────────────

export const VIEWER_RE = /^[A-Za-z0-9_-]{43}$/;

/** `#v=<43 chars>` in a fragment, or null. Never the TV's `#k=`. */
export function viewerFromHash(hash: string): string | null {
  const m = /(?:^#|&)v=([A-Za-z0-9_-]{43})(?:&|$)/.exec(hash);
  return m ? m[1] : null;
}

/** The fragment without its `v=` part ("" when nothing else was in it). */
export function hashWithoutViewer(hash: string): string {
  const rest = hash.replace(/^#/, "").split("&").filter((p) => p && !/^v=/.test(p));
  return rest.length ? `#${rest.join("&")}` : "";
}

// ── The hand-off to the box shell (C8) ─────────────────────────────────────

/** The N95's court-watch LAN page. Only a paired TV, at top level, is ever sent here. */
export const UNBOOKED_BOX = "http://10.1.10.124:8091";

/** Where to send the TV: the shell for the page, with the launch tag (?k=, so tv-keeper can
 *  still tell which launch is on the glass) and the board key (#k=, so the shell can beat
 *  for this TV and frame the site with it). */
export function unbookedHandoffUrl(page: PresencePage, key: string, launchTag: string | null): string {
  return `${UNBOOKED_BOX}/tv/unbooked/${page}${launchTag ? `?k=${launchTag}` : ""}#k=${key}`;
}

/** After the shell sends a TV back (?unbooked=back), do not send it again for this long.
 *  Separate from replay's hold (exton-replay-back-at), so neither feature blocks the other. */
export const UNBOOKED_BACK_HOLD_MS = 2 * 60_000;
export const UNBOOKED_BACK_KEY = "exton-unbooked-back-at";
/** Each hand-off this TV made, and whether the shell sent it back cleanly. */
export const UNBOOKED_LOG_KEY = "exton-unbooked-handoffs";
/** The loop guard's window: a THIRD hand-off inside it needs a clean ?unbooked=back first. */
export const HANDOFF_WINDOW_MS = 10 * 60_000;
/** Layout B must have been drawn this long before the TV is handed over. */
export const HANDOFF_SETTLE_MS = 3_000;

export type HandoffLog = { at: number; back: boolean }[];

/** The stored log, cleaned: valid entries inside the window (either side of now, so a TV
 *  clock set back cannot keep an entry forever), oldest first, at most ten. */
export function parseHandoffLog(raw: string | null, nowMs: number): HandoffLog {
  let v: unknown;
  try { v = raw ? JSON.parse(raw) : []; } catch { return []; }
  if (!Array.isArray(v)) return [];
  return v
    .filter((e): e is { at: number; back: boolean } => isObj(e) && typeof e.at === "number" && Number.isFinite(e.at) && typeof e.back === "boolean")
    .filter((e) => Math.abs(nowMs - e.at) < HANDOFF_WINDOW_MS)
    .map((e) => ({ at: e.at, back: e.back }))
    .sort((a, b) => a.at - b.at)
    .slice(-10);
}

/** The shell sent the TV back cleanly: the last hand-off ended as it should. */
export function noteBack(log: HandoffLog): HandoffLog {
  if (!log.length) return log;
  return [...log.slice(0, -1), { ...log[log.length - 1], back: true }];
}

export function noteHandoff(log: HandoffLog, nowMs: number): HandoffLog {
  return [...log, { at: nowMs, back: false }].slice(-10);
}

/** Why the TV may not be handed over now, or null if it may.
 *  · "back-hold": the shell sent it back less than UNBOOKED_BACK_HOLD_MS ago;
 *  · "loop": two hand-offs already inside HANDOFF_WINDOW_MS and the last did not come back
 *    with ?unbooked=back. firetv-keeper's fullscreen reopen, and tv-keeper's relaunch, load
 *    the site's own URL with no parameter; without this the site would hand off again at
 *    once, every time (override 13). */
export function handoffBlocked(nowMs: number, backAtMs: number | null, log: HandoffLog): "back-hold" | "loop" | null {
  if (backAtMs !== null && Number.isFinite(backAtMs) && Math.abs(nowMs - backAtMs) < UNBOOKED_BACK_HOLD_MS) return "back-hold";
  const recent = log.filter((e) => Math.abs(nowMs - e.at) < HANDOFF_WINDOW_MS);
  if (recent.length >= 2 && !recent[recent.length - 1].back) return "loop";
  return null;
}

// ── Embed mode: the site inside the box shell (C8) ─────────────────────────

/** `?embed=box` AND inside a frame. Either alone is the normal page. */
export function isBoxEmbedFrom(search: string, framed: boolean): boolean {
  if (!framed) return false;
  try { return new URLSearchParams(search).get("embed") === "box"; } catch { return false; }
}

/** Whether preview-only things (fixtures, a dev shell origin) may run here: never on a
 *  production deployment (NEXT_PUBLIC_VERCEL_ENV) and never on the club's own hostnames,
 *  whatever the environment says. */
export function previewAllowed(vercelEnv: string | undefined, hostname: string): boolean {
  if (vercelEnv === "production") return false;
  const h = hostname.toLowerCase();
  return h !== "extonsports.com" && h !== "www.extonsports.com";
}

const ORIGIN_RE = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i;

/** The windows this page may post its tiles to: the box's LAN origin, and on a preview a
 *  configured dev origin (NEXT_PUBLIC_UNBOOKED_SHELL_DEV_ORIGIN) for a local shell. */
export function shellOrigins(devOrigin: string | undefined, preview: boolean): string[] {
  const out = [UNBOOKED_BOX];
  if (preview && devOrigin && ORIGIN_RE.test(devOrigin) && devOrigin !== UNBOOKED_BOX) out.push(devOrigin.replace(/\/$/, ""));
  return out;
}

export type TileRect = { court_id: string; x: number; y: number; w: number; h: number };
export type EmbedView = "normal" | "layout_b" | "thank_you";

/** Sent once the embedded page is up. */
export function readyMessage(page: PresencePage): { type: "esc-ready"; v: 1; page: PresencePage } {
  return { type: "esc-ready", v: 1, page };
}

/** The holes the box draws its tiles over, in CSS px of the iframe's viewport. Sent after
 *  layout, on any change, and every 5 s as a liveness tick (zero tiles is a valid tick). */
export function tilesMessage(seq: number, page: PresencePage, view: EmbedView, rects: TileRect[]) {
  return {
    type: "esc-tiles" as const, v: 1 as const, seq, page, view,
    tiles: rects
      .filter((r) => UUID_RE.test(r.court_id) && r.w > 0 && r.h > 0)
      .map((r) => ({ court_id: r.court_id, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) })),
  };
}

// ── The words (owner decisions; orangish-app docs/court-presence.md C9) ─────
/* ⛔ No arrow glyphs, and never the word "infraction". */

export type Line = { text: string; accent?: string; tail?: string };
export type BannerCopy = { main: string; sub: Line };

const BOOK_LINE: Line = { text: "Please book before you play: front desk, ", accent: "extonsports.com", tail: ", or scan the code" };
const MIXED_LINE: Line = { text: "If you haven’t booked, please book: front desk, ", accent: "extonsports.com", tail: ", or scan the code" };

/** "Court 2" / "Lane 2"; a court without a number keeps its label. */
export function courtName(sport: PresenceSport, c: { n: number | null; label: string }): string {
  return c.n !== null ? `${sport === "cricket" ? "Lane" : "Court"} ${c.n}` : c.label;
}

/** A tile's title: the platform's label for badminton ("BADMINTON 2", as on the approved
 *  mock-up), LANE n for cricket (the cricket board's noun). */
export function tileTitle(sport: PresenceSport, c: { n: number | null; label: string }): string {
  return sport === "cricket" && c.n !== null ? `LANE ${c.n}` : c.label.toUpperCase();
}

/** "8:00 PM", in the club's zone. */
export function endedClock(ms: number): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(ms));
}

/** "8:03:12 PM", for the owner's snapshot stamp. */
export function stampClock(ms: number): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).format(new Date(ms));
}

export function bannerCopy(sport: PresenceSport, banner: Banner, courts: readonly PresenceCourt[]): BannerCopy {
  const lanes = sport === "cricket";
  const things = lanes ? "lanes" : "courts";
  if (banner === "mixed") return { main: `More ${things} are in use than are booked right now`, sub: MIXED_LINE };
  if (banner === "overstay") {
    const over = courts.filter((c): c is LiveCourt => c.display === "live" && c.alert && c.reason === "overstay");
    if (over.length === 1 && over[0].endedAtMs !== null) {
      return {
        main: `${courtName(sport, over[0])}’s time ended at ${endedClock(over[0].endedAtMs)}`,
        sub: { text: `Please finish up and clear the ${lanes ? "lane" : "court"}. Thank you!` },
      };
    }
    return { main: `These ${things}’ time has ended`, sub: { text: `Please finish up and clear the ${things}. Thank you!` } };
  }
  return { main: `These ${things} aren’t booked right now`, sub: BOOK_LINE };
}

export const THANKS_MAIN = "THANK YOU";
export const THANKS_SUB = "for respecting your time slot";

export type ChipFace = { text: string; glow: boolean };

/** The chip on a live tile: glowing NOT BOOKED (or TIME ENDED 8:00 PM) where people are,
 *  a static NOT BOOKED on an empty court shown beside them. */
export function chipFace(c: LiveCourt): ChipFace {
  if (c.alert && c.reason === "overstay" && c.endedAtMs !== null) return { text: `TIME ENDED ${endedClock(c.endedAtMs)}`, glow: true };
  return { text: "NOT BOOKED", glow: c.alert };
}

/** The owner's tuning line for one court: "Badminton 2: 3 people, 2:10 in suspect". */
export function ownerLine(c: OwnerCourt): string {
  const sport = c.sport === "cricket" ? "Lane" : "Court";
  const n = /(\d+)\s*$/.exec(c.label)?.[1];
  const who = n ? `${sport} ${n}` : c.label;
  const people = c.readable === false ? "camera unreadable" : c.persons === null ? "no count" : `${c.persons} ${c.persons === 1 ? "person" : "people"}`;
  const st = c.state && c.state !== "idle" && c.stateS !== null ? `, ${Math.floor(c.stateS / 60)}:${String(c.stateS % 60).padStart(2, "0")} in ${c.state}` : "";
  const watch = c.watch ? "" : " (booked)";
  return `${who}${watch}: ${people}${st}`;
}
