import { instantMs } from "./presence-pure";
import type { TvId } from "./tv-screens";

/* THE CLOSING SCREEN, THE PURE HALF (2026-12-15).
   ──────────────────────────────────────────────────────────────────────────
   Aniket: "5 mins before the last booking of the day ends, push a screen on all the TVs that
   this is the last booking of the day, please use the lockbox code to open the lockbox and
   lock the building", for about 20 minutes, the code and a picture of the lockbox on it, as
   "two pages, 10 seconds rotation". Nobody works at the club, and the front door does not
   lock by itself.

   THE PLATFORM DECIDES, THIS SITE DRAWS. app.orangish.io works out which booking is the last
   one, makes a code for the evening and answers GET /api/public/closing-screen to a TV's own
   board key (orangish-app docs/lockbox-codes.md). When a TV starts (5 minutes before the end;
   the badminton and cricket TVs only AT the end, so as not to cover their codes to extend a
   booking) and whether it may show the digits at all are that screen's own settings there.
   closing-screen.fixture.json is the contract; both repos keep the same copy and test against
   it.

   ⚠️ THE EXTEND CODES DO NOT STOP AT THE END. For 10 minutes after it the court TV's board says
   "YOUR TIME IS UP. Scan now to keep playing" (extend-feed.ts closesAt), and they can still be
   paid for. After the last booking of the day this screen covers them: found in review on
   16 Dec, and Aniket's to decide before it is switched on.

   ⛔ THE DIGITS OPEN THE BUILDING. So, here:
     · an answer older than MAX_AGE_MS is not shown, digits included. Every other feed on
       these TVs keeps its last good answer; this one must not (a booking made late the same
       night takes the screen down, and a TV that has lost the network cannot know);
     · only the answer's own `code` is ever drawn, with no default and no placeholder;
     · they live in memory only: never localStorage, an address, the heartbeat or a log line
       (closing-pure.test.mjs reads the files for that).

   Pure, and run directly by node --test (closing-pure.test.mjs). */

export type CodeWhere = "here" | "other_screen" | "none";

export type Closing = {
  endsAtMs: number;
  /** When THIS screen's page goes up and comes down. */
  fromMs: number;
  untilMs: number;
  /** Null when some sport that is on last does not follow the automatic lights. */
  lightsOffAtMs: number | null;
  code: { digits: string; untilMs: number } | null;
  codeWhere: CodeWhere;
  tz: string;
  phone: string | null;
};

export type ClosingAnswer = { nowMs: number; nextPollMs: number; closing: Closing | null };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export const POLL_MIN_MS = 5_000;
export const POLL_MAX_MS = 60_000;

function parseOne(v: unknown): Closing | null {
  if (!isObj(v)) return null;
  const endsAtMs = instantMs(v.endsAt), fromMs = instantMs(v.from), untilMs = instantMs(v.until);
  if (endsAtMs === null || fromMs === null || untilMs === null) return null;
  if (fromMs > endsAtMs || endsAtMs >= untilMs) return null;
  const lightsOffAtMs = v.lightsOffAt === null ? null : instantMs(v.lightsOffAt);
  if (v.lightsOffAt !== null && lightsOffAtMs === null) return null;
  const where = v.codeWhere;
  if (where !== "here" && where !== "other_screen" && where !== "none") return null;
  let code: Closing["code"] = null;
  if (v.code !== null) {
    if (!isObj(v.code) || typeof v.code.digits !== "string" || !/^\d{4,9}$/.test(v.code.digits)) return null;
    const codeUntil = instantMs(v.code.until);
    if (codeUntil === null) return null;
    code = { digits: v.code.digits, untilMs: codeUntil };
  }
  // Digits and "here" come together or not at all.
  if ((code !== null) !== (where === "here")) return null;
  /* Typed by hand in the club's settings: "(484) 252-2523 ext 2" costs the line with the number
     on it, never the rest of the answer. */
  const phone = typeof v.phone === "string" && /^[0-9+() .-]{7,24}$/.test(v.phone) ? v.phone : null;
  if (typeof v.tz !== "string") return null;
  try { new Intl.DateTimeFormat("en-US", { timeZone: v.tz }); } catch { return null; }
  return { endsAtMs, fromMs, untilMs, lightsOffAtMs, code, codeWhere: where, tz: v.tz, phone };
}

/** The platform's answer, checked field by field; null for anything that is not the contract.
 *  Unknown extra keys are ignored. */
export function parseClosing(body: unknown): ClosingAnswer | null {
  if (!isObj(body) || body.v !== 1) return null;
  const nowMs = instantMs(body.now);
  if (nowMs === null || typeof body.nextPollMs !== "number" || !Number.isFinite(body.nextPollMs)) return null;
  const closing = body.closing === null ? null : parseOne(body.closing);
  if (body.closing !== null && closing === null) return null;
  return { nowMs, nextPollMs: Math.min(POLL_MAX_MS, Math.max(POLL_MIN_MS, body.nextPollMs)), closing };
}

// ── This TV's clock, corrected by the answer's ────────────────────────────

/** One moment on this TV: performance.now() and Date.now(). */
export type Mark = { perf: number; wall: number };

/** How long ago `then` was, by whichever clock says longer. A TV's date can be put right at any
 *  moment, and its steady clock may stop while the set sleeps; either way the answer must read
 *  as OLDER than it is, never as fresher. */
export function since(then: Mark, now: Mark): number {
  return Math.max(now.perf - then.perf, now.wall - then.wall, 0);
}

/** The last answer. `sent` and `got` are when it was asked for and when it came; `missed`, that
 *  a poll has failed since `from`. */
export type Taken = { answer: ClosingAnswer; sent: Mark; got: Mark; missed: boolean };

/** An answer older than this is not shown. */
export const MAX_AGE_MS = 90_000;

/** The platform's clock now, as this TV carries it on from the answer. */
const clockOf = (t: Taken, at: Mark): number => t.answer.nowMs + since(t.got, at);

/** How long until this screen's page goes up; 0 or less once it may, or with nothing closing. */
const untilFrom = (t: Taken, at: Mark): number => (t.answer.closing ? t.answer.closing.fromMs - clockOf(t, at) : 0);

// ── What a poll's result does ─────────────────────────────────────────────

/** After a poll that failed. */
export const RETRY_MS = 15_000;

/** A poll's HTTP answer (0: no answer, or one that is not JSON; `answer` null: not the
 *  contract). 401, 403 and 404 mean this screen may not ask, or there is nothing to ask:
 *  whatever was up comes down at once. Anything else that is not a good answer is a miss: the
 *  last one stands until it is MAX_AGE_MS old.
 *
 *  `waitMs` is the wait until the next poll: the platform's own pace (RETRY_MS after a miss),
 *  and in any case exactly at `from`, which is when it starts to send the digits. */
export function afterPoll(
  last: Taken | null, status: number, answer: ClosingAnswer | null, sent: Mark, got: Mark,
): { taken: Taken | null; waitMs: number } {
  if (status === 401 || status === 403 || status === 404) return { taken: null, waitMs: POLL_MAX_MS };
  const good = status === 200 && answer;
  const taken = good
    ? { answer, sent, got, missed: false }
    : last && { ...last, missed: last.missed || untilFrom(last, got) <= 0 };
  const pace = good ? answer.nextPollMs : RETRY_MS;
  const toFrom = taken ? untilFrom(taken, got) : 0;
  return { taken, waitMs: toFrom > 0 ? Math.min(pace, toFrom) : pace };
}

// ── What is on the screen ─────────────────────────────────────────────────

export type ClosingFace = {
  /** The last booking has ended (page 1's other wording). */
  after: boolean;
  endsAt: string;
  lightsOffAt: string | null;
  /** The digits as they are drawn, in two groups, and the hour the code stops working. */
  code: { groups: [string, string]; until: string } | null;
  /** Without digits: the TVs to read them on, "On the reception TV" a line at a time; null when
   *  the code is only in the booking email. */
  onTvs: string[] | null;
  phone: string | null;
};

/** "10:00 PM" in the club's time zone, with a space that never breaks over two lines. */
export function clubTime(ms: number, tz: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(ms)).replace(/\s/g, "\u00a0");
}

/** 1234567 is read, typed and photographed as 123 4567. */
export function groups(digits: string): [string, string] {
  const cut = Math.floor(digits.length / 2);
  return [digits.slice(0, cut), digits.slice(cut)];
}

/** The TVs Aniket chose to show the digits (15 Dec): reception from before the end, the two at the
 *  courts and lanes from the end. The platform holds the setting; this is only for the words. */
const CODE_TVS: readonly TvId[] = ["reception", "badminton", "cricket"];

/** "other_screen", in words, on this TV. The answer says that another TV has the code, not which,
 *  so these name every one it can be, and never the TV they are read on: before the end that is
 *  reception alone; after it, any of the three may be the only one (reception's key was made
 *  again, say, and its new row starts switched off). */
function onTvs(tv: TvId, after: boolean): string[] {
  const all = CODE_TVS.filter((x) => x !== tv);
  const at = after || tv === "reception" ? all : all.slice(0, 1);
  const last = at.length - 1;
  if (last === 0) return ["On the", at[0], "TV"];
  return ["On the", ...at.map((x, i) => (i === last ? `${x} TVs` : i === last - 1 ? `${x} and` : `${x},`))];
}

/** What to draw now on this TV, or null: nothing, the TV's own screen. */
export function closingFace(t: Taken | null, at: Mark, tv: TvId): ClosingFace | null {
  const c = t?.answer.closing;
  if (!t || !c || since(t.sent, at) > MAX_AGE_MS) return null;
  const now = clockOf(t, at);
  if (now < c.fromMs || now >= c.untilMs) return null;
  /* An answer given BEFORE `from` cannot say where the code is: the reception TV's own says
     "another screen" until the digits are allowed. The poll made at `from` is on its way, so
     wait for it. If that poll fails the page still goes up, with the one line that is true
     either way, the booking email. */
  const early = t.answer.nowMs < c.fromMs;
  if (early && !t.missed) return null;
  const code = !early && c.code && now < c.code.untilMs ? c.code : null;
  const after = now >= c.endsAtMs;
  return {
    after,
    endsAt: clubTime(c.endsAtMs, c.tz),
    lightsOffAt: c.lightsOffAtMs === null ? null : clubTime(c.lightsOffAtMs, c.tz),
    code: code && { groups: groups(code.digits), until: clubTime(code.untilMs, c.tz) },
    onTvs: !early && c.codeWhere === "other_screen" ? onTvs(tv, after) : null,
    phone: c.phone,
  };
}
