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

   ⚠️ If the term is extended past 22 Dec, or the holiday cancellations change,
   this file does NOT follow automatically — nothing here reads the database at
   runtime. The sessions and this table are two separate statements of the same
   fact, and the sessions are the one that governs. */

export type SquadSlot = { day: string; time: string }

/** The weekly pattern. Three sessions a week, all coached, 60 minutes.
    Tue and Thu were dropped 2026-11-30 (Aniket: "moving forward, cancel the squash
    squads at exton on tues and thurs"); their 7 remaining sessions are cancelled in
    the platform. */
export const SQUAD_SCHEDULE: SquadSlot[] = [
  { day: 'Mon', time: '5:30–6:30pm' },
  { day: 'Sat', time: '10–11am' },
  { day: 'Sun', time: '10–11am' },
]

/* Said on the face of the card because it changes what a parent decides: the price is
   per session rather than a term fee. It also said "Max 12 players across three courts"
   until 2026-11-03, which published a cap (the owner's rule: never outside the app, see
   orangish-app docs and the 11-03 publishable-features audit). */
export const SQUAD_NOTE = '$35 a session.'

/* The breaks are listed rather than implied. A parent who turns up on
   Thanksgiving to a locked door remembers it; one who reads it here does not.
   These four dates are cancelled in the platform, not merely unpublished. */
export const SQUAD_TERM = 'Term runs to 22 December. No sessions on Thanksgiving, Christmas Eve, 26 or 27 December.'
