/* THE TIME-UP CHIME — the rules, with no browser in them (2026-11-15).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, 2026-11-15: "build the chime at time-up". The OFF COURT countdown (2026-10-25,
   board-lib courtNudges / nudgeFace) turns a booking's time into TIME UP at its end when
   another party is waiting for the court; from today a TV can also ring a chime at that
   moment. He reversed his 10-25 "no spoken announcement" for the extend offer on 11-02;
   this is a chime, not words, and only where the board already says TIME UP.

   WHEN: the first seconds of TIME UP, once per end instant per page. Not for ENDS IN
   (nobody is waiting), not for a holder who carries on (`continues` gives no nudge), never
   twice for one end however many courts or sports end then, and never again after a
   reload inside the window (chimeKey, kept in sessionStorage by the component).

   WHERE: per TV, in tv-screens.ts (`chime`: the sports whose TIME UP rings on that set).
   Absent means silent, which every set was when this shipped: the sound check with him
   on site came first (2026-11-15, 3 PM). What each set's browser allows is a fact about
   the set, not the code: the badminton VIZIO played page audio with no gesture on
   2026-11-10; the cricket Fire TV's Silk refused it (orangish-app docs/court-extend.md
   §11.2b) — app/components/TimeUpChime.tsx unlocks it on the OK press the N95 already
   sends. The component reports each play as PLAYED or BLOCKED in the test overlay.

   The sound is synthesised (Web Audio), not a file: nothing to fetch, cache or license,
   and the level is one number here. */

/** How long after the end a chime may still start. A screen that was asleep, reloading
 *  or on its 15 s grouping tick at the end still rings if it wakes inside this; one that
 *  wakes later does not ring a stale TIME UP. */
export const CHIME_WINDOW_MS = 20_000;

/** The level a live chime plays at, as a Web Audio gain where 1 is full scale (the TV's
 *  own volume sets the rest). PROVISIONAL until the 2026-11-15 sound check, which plays
 *  CHIME_TEST_LEVELS and picks one. */
export const CHIME_GAIN = 0.28;

/** The longest a test URL may stay live: ?chimetest=<until> beyond this is refused. */
export const CHIME_TEST_MAX_AHEAD_MS = 3 * 60 * 60_000;

/** The test's deadline from ?chimetest=<until> (epoch ms, or an ISO time), or null when the
 *  page must not test: no parameter, unreadable, already past, or more than
 *  CHIME_TEST_MAX_AHEAD_MS ahead (review, 2026-11-15). An ABSOLUTE time, not one counted
 *  from page load, because a set left on the test URL is relaunched hourly by tv-keeper
 *  and on every deploy: counted from load, it would ring again after each. */
export function testUntil(param: string | null, nowMs: number): number | null {
  if (param == null || param === "") return null;
  const n = /^\d{12,14}$/.test(param) ? Number(param) : Date.parse(param);
  if (!Number.isFinite(n) || n <= nowMs || n - nowMs > CHIME_TEST_MAX_AHEAD_MS) return null;
  return n;
}

/** The three levels the test mode cycles through (?chimetest=<until>), quiet to loud. */
export const CHIME_TEST_LEVELS = [0.2, 0.45, 0.9] as const;
/** The test rings once every this many ms ... */
export const CHIME_TEST_EVERY_MS = 12_000;
/** ... for this long, then stops by itself (a set left on the test URL goes quiet). */
export const CHIME_TEST_FOR_MS = 6 * 60_000;

export type ChimeStrike = { at: number; hz: number };

/** The chime: a three-tone hotel/airport chime, G4 C5 E5 rising, ONCE. Seconds from the
 *  start. The cricket lanes' sound since 2026-11-16 — Aniket chose it ("bell 4") from five
 *  options, after a ding-dong (approved at level 2, then "just one chime is ok" and "can we
 *  make the chime softer?") the same afternoon. */
export const CHIME_STRIKES: ReadonlyArray<ChimeStrike> = [
  { at: 0, hz: 392 },
  { at: 0.35, hz: 523.25 },
  { at: 0.7, hz: 659.25 },
];

/* A SOUND PER SPORT (2026-11-16, Aniket at the sound check: "Maybe have a different chime
   for badminton"). The badminton TV and the cricket TV hang in one hall, so each sport's
   TIME UP has its own pattern and nobody on a lane wonders whether it was theirs. Same
   bell tone, same level, different notes and rhythm. */
export const CHIME_SOUNDS: Readonly<Record<string, ReadonlyArray<ChimeStrike>>> = {
  Cricket: CHIME_STRIKES,
  /* Cricket's three-tone chime a fourth higher, C5 E5 G5, once (2026-11-16, Aniket: "do the
     same for badminton. similar chime"): the same family and rhythm, so the hall hears one
     kind of sound, but a brighter pitch tells badminton from the lanes. */
  Badminton: [
    { at: 0, hz: 523.25 }, { at: 0.35, hz: 659.25 }, { at: 0.7, hz: 783.99 },
  ],
  /* Squash (reception): three quick high dings on A5, twice. */
  Squash: [
    { at: 0, hz: 880 }, { at: 0.22, hz: 880 }, { at: 0.44, hz: 880 },
    { at: 1.5, hz: 880 }, { at: 1.72, hz: 880 }, { at: 1.94, hz: 880 },
  ],
};

/* SPOKEN ANNOUNCEMENTS ON THE CRICKET TV (2026-11-16). Aniket: "Your cricket lane <lane or
   lanes numbers> booking is ending in 5 mins. A free slot is available, scan the QR code to
   extend your time", and at the end "Your booking has ended. The lights will automatically
   turn off. If you are the last people in the building, please see your email for the
   lockbox code and lock up the place - Thanks for playing"; then "use the natural voice,
   female, lights off in 15 minutes", "just one chime is ok. jenny is good".

   Pre-recorded clips (public/tv/announce/, made by scripts/announce/make_clips.py with
   Microsoft's neural voice Jenny, the ding-dong first): nothing is spoken that was not
   recorded, and nothing personal is in them. One "ending" clip per set of lanes, two
   "ended" clips.

     ending — ANNOUNCE_BEFORE_MS before the end, ONLY while the TV is drawing that booking's
              extend codes (the entry's nudge has `scan`): it never promises a slot that is
              not on the screen. A private hire only.
     ended  — at the end, ONLY when nobody is next on its lanes (a 'free' nudge) and it is a
              private hire: a partner (the academy) holds its own keys and gets no lockbox
              code, and with a group waiting the TIME UP chime plays instead. It says when the
              lights go off, by the lights themselves (2026-12-29, endedMinutes): 10 minutes after
              every booking since 2027-01-02.
   Each once per end instant, in its first CHIME_WINDOW_MS, like the chime. */
export const ANNOUNCE_BEFORE_MS = 5 * 60_000;
export type AnnounceKind = "ending" | "ended";

/** "The lights will turn off automatically in N minutes" must be TRUE when it is said, and "lock
 *  up the place" is for a hall nobody is about to use. So "ended" plays only when no booking of
 *  the sport is still on after the end, or starts within this many minutes of it: 15, the
 *  10 a hall stays lit after a booking plus the 5 it is lit before the next (2027-01-02). */
export const ANNOUNCE_LIGHTS_GRACE_MIN = 15;

/** How many minutes the "ended" clips say (2026-12-29, Aniket: "for all private bookings (not
 *  CCCA PBA or our regulars like jeyaram and Rohitha), turn the light on and off 5 mins from the
 *  booking ... Update the TVs with this"). Since 2027-01-02 it is 10 for everybody ("turn the
 *  lights off 10 mins after their booking, including PBA and CCCA"). The first is today's rule;
 *  the 5 and the 15 stay recorded, and the TV says whichever the lights themselves say
 *  (endedMinutes). */
export const ENDED_MINUTES: readonly number[] = [10, 5, 15];

/** Which "ended" clip is true for an end at `endMs`, given when the lights really go off
 *  (board-lib lightsOffAfter), or null for silence, when they stay on for something else.
 *  Unknown (no lights in the feed): the 10 everybody has. */
export function endedMinutes(endMs: number, lightsOffMs: number | null | undefined): number | null {
  if (lightsOffMs == null || !Number.isFinite(lightsOffMs)) return ENDED_MINUTES[0];
  const left = (lightsOffMs - endMs) / 60_000;
  return ENDED_MINUTES.find((m) => Math.abs(left - m) <= 1) ?? null;
}

/** Is any of the sport's bookings on (or starting) within the grace after an end at `endMin`
 *  on `date`? `now` are the entries on court, `ahead` the ones still to start (club-local
 *  minutes, with their date). An end near midnight looks into the next day. */
export function zoneBusyAfter(
  endMin: number, date: string,
  now: ReadonlyArray<{ date?: string; to?: number }>,
  ahead: ReadonlyArray<{ date?: string; from?: number }>,
  nextDate: string,
): boolean {
  const until = endMin + ANNOUNCE_LIGHTS_GRACE_MIN;
  if (now.some((e) => e.date === date && (e.to ?? 0) > endMin)) return true;
  return ahead.some((e) =>
    (e.date === date && (e.from ?? Infinity) < until) ||
    (until > 1440 && e.date === nextDate && (e.from ?? Infinity) < until - 1440));
}

/** The courts each sport's clips were recorded for: cricket's lanes (2026-11-16) and, the
 *  same afternoon, badminton's courts ("do the same for badminton ... similar
 *  sounds/speech/narration"). */
export const ANNOUNCE_LANES: Readonly<Record<string, readonly string[]>> = { Cricket: ["1", "2", "3"], Badminton: ["1", "2", "3"] };

/** What a sport calls one of them in the clips: cricket has lanes, badminton courts. */
export const ANNOUNCE_NOUN: Readonly<Record<string, string>> = { Cricket: "lane", Badminton: "court" };

/** Is this announcement due now? `msToEnd` is the end instant minus now. */
export function announceDue(kind: AnnounceKind, msToEnd: number): boolean {
  const past = kind === "ending" ? ANNOUNCE_BEFORE_MS - msToEnd : -msToEnd;
  return past >= 0 && past < CHIME_WINDOW_MS;
}

/** One announcement per kind per end instant on a set. */
export function announceKey(kind: AnnounceKind, endMs: number): string {
  return `announce:${kind}:${Math.round(endMs)}`;
}

/** "lane 2", "lanes 1 and 3", "courts 1, 2 and 3" — how the clips say them. */
export function lanePhrase(labels: readonly string[], noun = "lane"): string {
  const l = [...labels];
  if (l.length === 1) return `${noun} ${l[0]}`;
  return `${noun}s ${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`;
}

/** The clip's path on the site, or null when there is none for these lanes (an unknown lane,
 *  a sport that does not speak). `lanes` in any order; the file names them sorted. `minutes`:
 *  endedMinutes, for "ended" only. */
export function announceClip(sport: string, kind: AnnounceKind, lanes: readonly string[], minutes = 10): string | null {
  const known = Object.prototype.hasOwnProperty.call(ANNOUNCE_LANES, sport) ? ANNOUNCE_LANES[sport] : null;
  if (!known) return null;
  const slug = sport.toLowerCase();
  // The 15-minute clip keeps the name it has had since 2026-11-16.
  if (kind === "ended") return ENDED_MINUTES.includes(minutes) ? `/tv/announce/${slug}-ended${minutes === 15 ? "" : `-${minutes}`}.mp3` : null;
  const set = [...new Set(lanes)].sort((a, b) => Number(a) - Number(b));
  if (!set.length || !set.every((x) => known.includes(x))) return null;
  return `/tv/announce/${slug}-ending-${set.join("-")}.mp3`;
}

/** Every non-empty set of a sport's lanes, sorted — the clips the generator must make. */
export function laneSets(lanes: readonly string[]): string[][] {
  const out: string[][] = [];
  for (let m = 1; m < 1 << lanes.length; m++) out.push(lanes.filter((_, i) => m & (1 << i)));
  return out.sort((a, b) => a.length - b.length || a.join().localeCompare(b.join()));
}

/** The strikes for a sport; anything unknown rings the ding-dong. */
export function chimeStrikes(sport: string | null | undefined): ReadonlyArray<ChimeStrike> {
  return (sport && Object.prototype.hasOwnProperty.call(CHIME_SOUNDS, sport) && CHIME_SOUNDS[sport]) || CHIME_STRIKES;
}

/* HOW A SET PLAYS IT (2026-11-16 sound check). The badminton and reception VIZIOs reported
   Web Audio as playing and made no sound at volume 100; the same chime as an <audio> clip
   was heard on both. The cricket Fire TV (Silk) played Web Audio once unlocked. So: Silk
   gets the tone, everything else the clip. By user agent, as SilkFullscreen.tsx does. */
export function chimeVia(userAgent: string): "tone" | "clip" {
  return /\bSilk\//.test(userAgent) ? "tone" : "clip";
}
/** A soft bell: the fundamental and two quiet overtones (multiple, amplitude). SOFTER since
 *  2026-11-16 (Aniket: "can we make the chime softer?"): the 3rd and inharmonic 4.16th
 *  overtones that gave the strike its edge are down or gone, the attack is slower
 *  (CHIME_ATTACK_S), and CHIME_GAIN went 0.45 -> 0.28. */
export const CHIME_PARTIALS: ReadonlyArray<readonly [number, number]> = [[1, 1], [2, 0.12], [3, 0.03]];
/** How long a strike takes to reach full level: a felt mallet rather than a hard one. */
export const CHIME_ATTACK_S = 0.02;
/** One strike's ring-out, in seconds (overtones die faster: this / sqrt(multiple)). */
export const CHIME_DECAY_S = 1.8;
/** The sum of the partials' amplitudes: the master gain divides by it, so a strike's
 *  peak is the requested level and the loudest test level cannot clip. */
export const CHIME_PEAK = CHIME_PARTIALS.reduce((s, [, a]) => s + a, 0);

/** Does the chime ring now? `face` is nudgeFace's kind this second; `msPastEnd` is now
 *  minus the end instant. Only TIME UP, and only in its first CHIME_WINDOW_MS. */
export function chimeDue(face: string, msPastEnd: number): boolean {
  return face === "timeUp" && msPastEnd >= 0 && msPastEnd < CHIME_WINDOW_MS;
}

/* EVERY BOOKING RINGS AT ITS END (2027-01-02, Aniket: "add the chime for every booking,
   including PBA and CCCA", which takes back 2026-11-16's "only for private bookings, not PBA").
   The chime alone, at every end (board-lib bookingEnds), whoever is next or nobody; the spoken
   "ended" stays private, because it speaks of a lockbox code and partners hold their own keys.

   A LONGER WINDOW than TIME UP's. Junior sessions are on the N95's replay screen, which hands
   the TV back a few seconds after the end, and the cricket set's browser then needs the N95's
   key press before it may make a sound. So the ring may start up to 90 s late; once only.

   FROM THE THIRD SECOND, so that the spoken clip, which opens with this very chime, or the
   countdown's own TIME UP chime goes first, and this one then stays silent. */
export const END_CHIME_FROM_MS = 2_000;
export const END_CHIME_WINDOW_MS = 90_000;
export function endChimeDue(msPastEnd: number): boolean {
  return msPastEnd >= END_CHIME_FROM_MS && msPastEnd < END_CHIME_WINDOW_MS;
}

/** The second chime of the lights-off countdown (2027-01-02, LightsOut.tsx): with two minutes
 *  left, in its first CHIME_WINDOW_MS, once per switch-off. */
export const LIGHTS_CHIME_LEFT_MS = 2 * 60_000;
export function lightsChimeDue(leftMs: number): boolean {
  return leftMs <= LIGHTS_CHIME_LEFT_MS && leftMs > LIGHTS_CHIME_LEFT_MS - CHIME_WINDOW_MS;
}
export function lightsChimeKey(offMs: number): string {
  return `chime:lights:${Math.round(offMs)}`;
}

/** One chime per end INSTANT on a page — however many courts, entries or sports end then. */
export function chimeKey(endMs: number): string {
  return `chime:${Math.round(endMs)}`;
}

/** Whether a set rings for a sport: its `chime` list names it. Exact, case-sensitive
 *  sport names as the feed gives them ("Badminton", "Cricket", "Squash"). */
export function chimesFor(sports: readonly string[] | undefined, sport: string): boolean {
  return Array.isArray(sports) && sports.includes(sport);
}

/** The test mode's level for its n-th ring (0-based): cycles 1, 2, 3, 1, ... unless
 *  `pinned` (1..3, from ?chimelevel=) holds one. Returns the 1-based level and its gain. */
export function testLevel(n: number, pinned?: number | null): { level: number; gain: number } {
  const count = CHIME_TEST_LEVELS.length;
  const level = pinned && pinned >= 1 && pinned <= count ? Math.floor(pinned) : (Math.max(0, Math.floor(n)) % count) + 1;
  return { level, gain: CHIME_TEST_LEVELS[level - 1] };
}
