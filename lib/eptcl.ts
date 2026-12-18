// Exton Premier League 2027 (tennis cricket) — the facts, the sign-up rules and the pay link,
// in one place. The name: "EPTCL" on 9 Dec, "Tennis Cricket League" (TCL) from 10 Dec, the
// Exton Premier League (EPL) since 15 Dec (Aniket: "let's change this to EPL - exton premier
// league"); the EPTCL_ names, app/eptcl/ and public/eptcl/ stayed, as code.
//
// 2026-12-09 (Aniket: "create a page extonsports.com/eptcl with the details
// and a sign up form and payment link. Ask details of the team names, primary contact
// person name, email and phone.").
//
// ONE SOURCE. The page (app/epl/page.tsx since 2026-12-15; see EPTCL_PATH), its form, the
// sign-up route (app/api/eptcl/register/route.ts) and the confirmation email all read from
// here, so the fee, the deadline and the pay link cannot disagree with each other. The
// league facts are the 2027 flyer's (v7, 9 Dec): the schedule spreadsheet's 97 matches, with
// the 15-minute warm-up break Aniket added the same day — so a team's longest wait is 1 hr
// 30 min, not the spreadsheet's 1 hr 20 min.
//
// 2026-12-18 (Aniket: "make it upto 24 teams, other details remain the same", with cash
// prizes for Bracket 1 and gift vouchers for Brackets 2 and 3): up to 24 teams in 4 groups of
// 6 (his table: 1st & 2nd Cup, 3rd & 4th Plate, 5th & 6th Bowl), 11–13 matches guaranteed
// (his choice the same day, over "9+", which also covered groups of 5). The 20-team draw
// (97 matches) no longer stands, so the page says the draw is published once registration
// closes. The flyer of the same day says all of this.
//
// PAYMENT goes through the club's own pay page (PAY_URL, app.orangish.io/pay/exton-sports):
// Zelle or card, no fee, and every payment is RECORDED there against Exton. The link is
// prefilled — amount, a note naming the team, the contact's name and email — using the pay
// page's own ?amount=&note=&name=&email= prefill (orangish-app lib/general-payment-rules.ts
// parsePayPrefill). Each value is re-judged there by the same rules as typing it, so the
// rules below mirror those (no control or invisible characters, nothing link-like) — a team
// name that passes here is never silently dropped from the note there.
//
// No imports beyond ./booking, so node:test runs this file directly (lib/eptcl.test.mjs).

import { PAY_URL } from './booking'

/** The league's page. /epl since 2026-12-15 (the rename to the Exton Premier League). It was
 *  /eptcl on 9 Dec and /tcl from 10 Dec, and flyers, QR codes, the intro video and sent emails
 *  still print both, so next.config.ts keeps each as a permanent redirect straight to this
 *  (exactly /eptcl and /tcl, never what is served under them). The EPTCL_ names stay: they are
 *  code, not the URL. */
export const EPTCL_PATH = '/epl'
/** "Exton Premier League" alone does not say which sport, and "EPL" is football's to most
 *  people, so wherever a reader may not know, EPTCL_SPORT (or "tennis-ball cricket") is beside
 *  it: the small line over every heading, as on the crest, and the link previews and emails. */
export const EPTCL_NAME = 'Exton Premier League 2027'
export const EPTCL_SHORT = 'EPL 2027'
export const EPTCL_SPORT = 'Tennis Cricket'

export const EPTCL_FEE_DOLLARS = 600
/** The most teams the league takes (2026-12-18; 20 until then). Always shown as "up to". */
export const EPTCL_TEAMS = 24
/** 4 groups of 6, double round-robin: 10 group matches, and every finishing place goes into a
 *  bracket of 8 (QF, SF, Final), so at least 11 (out in the QF) and at most 13 (a finalist). */
export const EPTCL_MIN_MATCHES = 11
export const EPTCL_MAX_MATCHES = 13

/** Registration closes at the end of 31 Dec 2026, club time: midnight ET = 05:00 UTC (EST). */
export const EPTCL_DEADLINE_LABEL = 'December 31, 2026'
export const EPTCL_DEADLINE_MS = Date.parse('2027-01-01T05:00:00Z')

/**
 * Open until the deadline, unless EPTCL_REGISTRATION=closed (to close early when the 24
 * places are taken — one env var and a redeploy, no code change). Read inside the function
 * so the force-dynamic route sees the current value on every request.
 */
export function registrationOpen(now: number = Date.now()): boolean {
  if ((process.env.EPTCL_REGISTRATION || '').trim().toLowerCase() === 'closed') return false
  return now < EPTCL_DEADLINE_MS
}

/**
 * The EPL Open Field: free, for all tennis-ball cricket teams, all 3 lanes as one field,
 * Sat 26 Dec 2026 and Sun 3 Jan 2027, 12–2 PM, RSVP by text. Its one-page flyer (with the prize
 * money and the league basics; Aniket, 18 Dec: "Put the new flyer on the website too") shows on
 * /epl until the end of Sun 3 Jan, club time: midnight ET = 05:00 UTC (EST). /epl revalidates
 * hourly, so it goes within the hour after that.
 */
export const EPL_OPEN_FIELD_DATES = 'Sat Dec 26 and Sun Jan 3, 12–2 PM'
export const EPL_OPEN_FIELD_ENDS_MS = Date.parse('2027-01-04T05:00:00Z')
export function openFieldUpcoming(now: number = Date.now()): boolean {
  return now < EPL_OPEN_FIELD_ENDS_MS
}

// ── What a person types ────────────────────────────────────────────────────

export const TEAM_MAX = 60
export const NAME_MAX = 80

const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F]/
// Written as \u escapes (never the characters themselves): soft hyphen, Arabic letter
// mark, Hangul fillers, Mongolian vowel separator, zero-width and bidi controls, word joiner.
const INVISIBLE_RE = /[\u00AD\u061C\u115F-\u1160\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u3164\uFEFF\uFFA0]/
const URLISH_RE = /:\/\/|www\./i
const DOMAINISH_RE = /[a-z0-9-]\.(?:[a-z]{2,})(?:\b|\/)/i
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim()
const codePoints = (s: string) => [...s].length

/** A team or person name: 2..max code points, at least one letter, nothing hidden or link-like. */
function cleanName(raw: unknown, max: number): string | null {
  if (typeof raw !== 'string') return null
  // As the pay page does it: whitespace (CR/LF included) is collapsed to single spaces FIRST,
  // so the result is always one line — safe in an email subject — and any control character
  // still left after that is refused.
  const s = collapse(raw)
  // Length in UTF-16 units as well as code points: the platform cuts its fields with .slice(),
  // so a name that passes here is never cut there (an emoji is two units).
  if (codePoints(s) < 2 || s.length > max) return null
  if (CONTROL_RE.test(s) || INVISIBLE_RE.test(s) || URLISH_RE.test(s) || /[<>]/.test(s) || !/\p{L}/u.test(s)) return null
  // Nothing that reads as a contact or a link (review, 9 Dec): the confirmation email repeats
  // the team and the contact name to whatever address was typed, so they must not be able to
  // carry an email address, a domain ("paypa1-help.com") or a phone number.
  if (s.includes('@') || DOMAINISH_RE.test(s) || s.replace(/\D/g, '').length >= 7) return null
  return s
}

/** A US phone number as E.164 (+1XXXXXXXXXX), or null. NANP: area code and exchange start 2-9.
 *  US only on purpose: the platform files the sign-up in the Exton inbox keyed on a ten-digit
 *  number and refuses anything else (orangish-app app/api/public/enquiry). */
export function normalizeUsPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  if (/[^\d\s().+-]/.test(raw.trim())) return null
  let d = raw.replace(/\D/g, '')
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1)
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) return null
  return `+1${d}`
}

export function formatUsPhone(e164: string): string {
  const d = e164.replace(/^\+1/, '')
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

export type Registration = { team: string; name: string; email: string; phone: string }
export type Field = keyof Registration

export const FIELD_ERRORS: Record<Field, string> = {
  team: `Enter your team name (2 to ${TEAM_MAX} characters, letters, no links or numbers).`,
  name: 'Enter the primary contact’s name.',
  email: 'Enter a valid email address.',
  phone: 'Enter a valid US phone number, like (484) 555-0123.',
}

/** Validates the four fields. Returns the cleaned registration, or the first field that fails. */
export function parseRegistration(body: Record<string, unknown>):
  | { ok: true; value: Registration }
  | { ok: false; field: Field; error: string } {
  const team = cleanName(body.team, TEAM_MAX)
  if (!team) return { ok: false, field: 'team', error: FIELD_ERRORS.team }
  const name = cleanName(body.name, NAME_MAX)
  if (!name) return { ok: false, field: 'name', error: FIELD_ERRORS.name }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, field: 'email', error: FIELD_ERRORS.email }
  const phone = normalizeUsPhone(body.phone)
  if (!phone) return { ok: false, field: 'phone', error: FIELD_ERRORS.phone }
  return { ok: true, value: { team, name, email, phone } }
}

// ── Paying ───────────────────────────────────────────────────────────────────

/** The pay page's "What it's for" (≤ 140 there; ≤ 71 here): "EPL 2027 · <team>", or just
 *  "EPL 2027 ·" for the general link, for the payer to finish with their team — never a
 *  placeholder sent as if it were a value (review, 9 Dec). Until 2026-12-15 it read
 *  "EPTCL 2027 · <team>", as the Zelle line on the first flyers does: the same league. */
export function payNote(team?: string): string {
  return team ? `${EPTCL_SHORT} · ${team}` : `${EPTCL_SHORT} ·`
}

/**
 * The prefilled CARD link (Aniket, 9 Dec: "have a link to pay via stripe"): the club's pay
 * page with card chosen, which hands over to Stripe Checkout (card, Apple Pay, Google Pay;
 * no fee). With a registration: the team in the note, and the contact's name and email
 * filled in. Without: the fee and a note to finish with the team name.
 */
export function eptclPayUrl(r?: { team: string; name?: string; email?: string }): string {
  const q = new URLSearchParams({ amount: String(EPTCL_FEE_DOLLARS), note: payNote(r?.team), method: 'card' })
  if (r?.name) q.set('name', r.name)
  if (r?.email) q.set('email', r.email)
  return `${PAY_URL}?${q.toString()}`
}

/** A team name by the sign-up's own rules (2..60, letters, nothing hidden, link-, email- or
 *  phone-shaped), or null. The pay section asks for it before it hands over to the pay page
 *  (Aniket, 9 Dec: "add a mandatory field for team name"). */
export function cleanTeamName(raw: unknown): string | null {
  return cleanName(raw, TEAM_MAX)
}

/**
 * ZELLE, shown as a QR on the page (Aniket, 9 Dec: "for zelle, show the zelle QR code") —
 * and the SAME Zelle as the rest of Exton Sports Center ("use the same Zelle as we have
 * been using for Exton Sports Center"): byte for byte the payload the club's pay page uses
 * (orangish-app lib/pay-page.ts, pinned in its tests/smoke/general-payment.test.ts), i.e.
 * {"name":"SQUASH TIGERS","token":"exton-sports-center"}. public/eptcl/zelle-qr.{svg,png}
 * encode exactly this; lib/eptcl.test.mjs checks the string. As on the pay page, no enrolled
 * email or phone is printed beside it — only the name Zelle shows and the tag.
 */
export const EPTCL_ZELLE = {
  payload: 'https://enroll.zellepay.com/qr-codes?data=eyJuYW1lIjoiU1FVQVNIIFRJR0VSUyIsInRva2VuIjoiZXh0b24tc3BvcnRzLWNlbnRlciJ9',
  name: 'SQUASH TIGERS',
  tag: 'exton-sports-center',
  qrSvg: '/eptcl/zelle-qr.svg',
  qrPng: '/eptcl/zelle-qr.png',
} as const

// ── The league, as the 2027 flyer (v7) states it ─────────────────────────────

export const EPTCL_FACTS = {
  start: 'Saturday, January 16, 2027',
  finals: 'March 20–21, 2027',
  days: 'Saturdays & Sundays, 1:00 PM onwards',
  venue: 'Exton Sports Center, 4 Tabas Lane, Building 2, Exton, PA 19341',
  // The last line: Aniket, 9 Dec, "also say - free T-shirt for the players for their first
  // match" (the fee card on the page and the confirmation email say it too).
  format: [
    `Up to ${EPTCL_TEAMS} teams in 4 groups of 6`,
    'Pure intra-group double round-robin: each team plays its group rivals twice',
    '10 group matches per team, then knockouts',
    'A free T-shirt for every player at their first match',
  ],
  rules: [
    // "matches", never "games" (Aniket, 9 Dec).
    `${EPTCL_MIN_MATCHES}–${EPTCL_MAX_MATCHES} matches guaranteed per team`,
    `10 group matches, then at least 1 knockout: up to ${EPTCL_MAX_MATCHES} for a finalist`,
    '10 overs per innings · 1-hour match slots',
    '15-minute break between matches for warm-ups',
    'Max 2 matches a day · no wait over 1 hr 30 min',
  ],
  tiers: [
    { name: 'Cup', bracket: 'Bracket 1', who: '1st & 2nd per group', rounds: 'QF, SF, Final' },
    { name: 'Plate', bracket: 'Bracket 2', who: '3rd & 4th per group', rounds: 'QF, SF, Final' },
    { name: 'Bowl', bracket: 'Bracket 3', who: '5th & 6th per group', rounds: 'QF, SF, Final' },
  ],
  // Aniket, 18 Dec: "In addition to trophies, we also have cash prizes of $1000 for the winner
  // of bracket 1, cash prize of $500 for the bracket 1 runner up. Gift vouchers for winner and
  // runner up for bracket 2 and bracket 3." No voucher amount was given, so none is shown.
  prizes: [
    { name: 'Cup', bracket: 'Bracket 1', winner: '$1,000 cash', runnerUp: '$500 cash' },
    { name: 'Plate', bracket: 'Bracket 2', winner: 'Gift voucher', runnerUp: 'Gift voucher' },
    { name: 'Bowl', bracket: 'Bracket 3', winner: 'Gift voucher', runnerUp: 'Gift voucher' },
  ],
  turf: [
    { value: '100', unit: 'ft', label: 'Turf length', icon: 'lane' },
    { value: 'Full', unit: 'run-up', label: 'Bowler’s run-up', icon: 'runup' },
    { value: '18', unit: 'ft', label: 'Net ceiling height', icon: 'height' },
  ],
  // Scoring is on CricClubs (Aniket, 9 Dec): every ball is scored there, the live score is
  // overlaid on our stream, and scorecards and stats live on CricClubs. Replays are ours.
  stream: [
    { title: 'Live score', text: 'Scored on CricClubs, live on the stream', icon: 'score' },
    { title: 'Replays', text: 'Replays of the key moments', icon: 'replay' },
    { title: 'Match stats', text: 'Scorecards and player stats on CricClubs', icon: 'stats' },
  ],
} as const
