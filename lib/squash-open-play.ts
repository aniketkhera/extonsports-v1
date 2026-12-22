/* Squash open play at Exton, 2026-12-22: one place for its address, its facts and its words, shared by
   its page (app/squashopenplay/page.tsx), the form, the relay (app/api/squash-open-play/route.ts), the
   sitemap and the test (lib/squash-open-play.test.mjs).

   Aniket, 22 Dec: "schedule open-play for squash - 630pm to 830pm MWF starting Jan 11th ... Registration
   is required. Bring your own rackets and clean non-marking shoes. Add - two squash ball machines on
   site for practice." Then "It's free for weeks 1, 2 and 3. Fee of $10 per player after per day", "2
   courts to start with - courts 1 and 2", and "create a page - extonsports.com/squashopenplay - where
   people can register with their email id and/or phone."

   The evenings are the platform's: a repeating 'Squash Open Play' event that holds SQUASH 1 and 2
   (orangish-app docs/open-play.md). The page lists them from GET /api/public/open-play and registers
   through this site's relay to POST /api/public/open-play, which files one row per evening and emails
   the club. NOTHING IS SENT TO THE PERSON (not the typed address, not the number): their confirmation
   is the page. The flyer: ~/exton-sports-marketing/squash-open-play-2027-01/ on orangish-home. */

export const SQUASH_OPEN_PLAY_PATH = "/squashopenplay";
/** The platform's programme (orangish-app lib/open-play-registration.ts PROGRAMMES). */
export const SQUASH_OPEN_PLAY_PROGRAMME = "squash-open-play";
export const CLUB_TZ = "America/New_York";

export const SOP = {
  title: "Squash Open Play",
  days: "Monday, Wednesday and Friday",
  daysShort: ["Mon", "Wed", "Fri"] as const,
  time: "6:30–8:30 PM",
  startsLabel: "Monday, January 11",
  courts: "Squash courts 1 and 2",
  freeLabel: "Jan 11–29",
  /** Free while the evening is BEFORE this local date (weeks 1 to 3); $10 per player per day from it. */
  feeFrom: "2027-02-01",
  feeFromLabel: "Monday, February 1",
  feeDollars: 10,
  machines: 2,
  bring: ["Your own racket", "Clean, non-marking shoes"] as const,
} as const;

/** The flyer, as made for WhatsApp/Instagram and print (public/squashopenplay/). */
export const SOP_FLYER = {
  png: "/squashopenplay/squash-open-play-flyer.png",
  pdf: "/squashopenplay/squash-open-play-flyer.pdf",
  share: "/squashopenplay/squash-open-play-share.jpg",
} as const;

export type Evening = { id: string; start: string; end: string };

/** The most evenings the page offers and one registration may pick (orangish-app
 *  lib/open-play-registration.ts MAX_EVENINGS; the platform also caps its answer). */
export const MAX_EVENINGS = 15;

/** The evening's date in the club's time, as YYYY-MM-DD. */
export function localDate(iso: string, tz: string = CLUB_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

/** "Mon, Jan 11" and "6:30–8:30 PM", in the club's time. */
export function eveningParts(e: Pick<Evening, "start" | "end">, tz: string = CLUB_TZ): { day: string; time: string } {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" }).format(new Date(e.start));
  const t = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
  const s = t(e.start), en = t(e.end);
  const same = s.slice(-2) === en.slice(-2);
  return { day, time: `${same ? s.slice(0, -3) : s}–${en}` };
}

/** What the evening costs a player: free in weeks 1 to 3, then the day fee. */
export function eveningPrice(e: Pick<Evening, "start">, tz: string = CLUB_TZ): { free: boolean; label: string } {
  return localDate(e.start, tz) < SOP.feeFrom ? { free: true, label: "Free" } : { free: false, label: `$${SOP.feeDollars}` };
}

/** Only well-formed evenings, soonest first, no repeats: what the page may offer from the platform's answer. */
export function cleanEvenings(raw: unknown): Evening[] {
  const list = Array.isArray((raw as { evenings?: unknown })?.evenings) ? (raw as { evenings: unknown[] }).evenings : [];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const seen = new Set<string>();
  const out: Evening[] = [];
  for (const x of list) {
    const e = x as Partial<Evening>;
    if (typeof e?.id !== "string" || !uuid.test(e.id) || seen.has(e.id)) continue;
    if (typeof e.start !== "string" || typeof e.end !== "string") continue;
    if (Number.isNaN(Date.parse(e.start)) || Number.isNaN(Date.parse(e.end))) continue;
    seen.add(e.id);
    out.push({ id: e.id, start: e.start, end: e.end });
  }
  return out.sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, MAX_EVENINGS);
}
