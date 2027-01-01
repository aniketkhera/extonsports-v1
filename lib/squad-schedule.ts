/* The Junior Squad timetable — the club's own coached squash squads, delivered
   by SquashTigers, on the academies row.
   ───────────────────────────────────────────────────────────────────────────────
   WHY THIS EXISTS NOW, WHEN THE CARD DELIBERATELY HAD NO TIMETABLE BEFORE.

   The SquashTigers row used to carry only "Enrolling now", with a comment in
   Hero.tsx explaining that squashtigers.com's published pattern is a GROUP-WIDE
   statement across NJ/PA/CT, qualified with "when school is in session" — so
   printing it as an Exton schedule would have been wrong.

   That reasoning was right and is now spent. As of 2026-10-05 the platform holds
   a real, Exton-specific programme: `Junior Squad` (squad_programs
   7a5053e1-c8cf-4b96-931a-3eb78a4f7db5), 55 dated sessions on three squash
   courts, each one blocking the floor in court_occupancy. This is that
   programme, not a national pattern.

   Hand-verified against the platform 2026-10-05, after the courts were allocated.

   ⚠️ If the term is extended past 28 March 2027, or a session is cancelled,
   this file does NOT follow automatically — nothing here reads the database at
   runtime. The sessions and this table are two separate statements of the same
   fact, and the sessions are the one that governs. */

export type SquadSlot = { day: string; time: string }

/** The weekly pattern. Two sessions a week, Saturday and Sunday mornings, all coached,
    60 minutes.
    Tue and Thu were dropped 2026-11-30 (Aniket: "moving forward, cancel the squash
    squads at exton on tues and thurs"); their 7 remaining sessions are cancelled in
    the platform.
    Mon was dropped 2026-12-07 (Aniket: "only sat morning and sun morning pls for squads
    at exton for squash"); its 3 remaining sessions (7, 14 and 21 Dec) are cancelled in
    the platform. */
export const SQUAD_SCHEDULE: SquadSlot[] = [
  { day: 'Sat', time: '10–11am' },
  { day: 'Sun', time: '10–11am' },
]

/* Said on the face of the card because it changes what a parent decides: the price is
   per session rather than a term fee. It also said "Max 12 players across three courts"
   until 2026-11-03, which published a cap (the owner's rule: never outside the app, see
   orangish-app docs and the 11-03 publishable-features audit). */
export const SQUAD_NOTE = '$35 a session.'

/* Breaks are listed rather than implied. A parent who turns up on a holiday to a
   locked door remembers it; one who reads it here does not.
   Until 2026-12-07 this listed Thanksgiving, Christmas Eve, 26 and 27 December and
   said the term ran to 22 December. With weekends only, the last session in the
   platform is Sun 20 December. Thanksgiving and Christmas Eve were weekday sessions,
   and 26/27 December fall after the term (both cancelled in the platform), so there
   is no break left to list.
   2027-01-01: the next term. Aniket: "schedule weekend squads and update the website
   too". 26 sessions are in the platform, every Sat and Sun 10-11 AM from 2 January to
   28 March, each holding SQUASH 1-3. No breaks. */
export const SQUAD_TERM = 'Saturday 2 January to Sunday 28 March.'
