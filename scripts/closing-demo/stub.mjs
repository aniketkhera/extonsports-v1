// The platform, as the TV pages see it, on one made-up evening (2026-12-15). Nothing here comes
// from production and nothing here ships: no page imports it (app/components/closing-pure.test.mjs
// checks), and record.mjs answers the pages' requests with it inside its own browser.
//
// Every answer is worked out from the moment it is asked for, so a page can be filmed running
// through the end of the evening on its own clock. The closing screen's answers are the contract's:
// closing-pure.test.mjs holds them against app/components/closing-screen.fixture.json.
import { readFileSync } from 'node:fs'
import { ALL_COURTS, B1, B2, B3, C1, C2, C3 } from '../tv-fit/scenarios.mjs'

const QR = JSON.parse(readFileSync(new URL('../../app/board/extend-qr.fixture.json', import.meta.url), 'utf8')).qr
const SQ = ALL_COURTS.filter((c) => c.sport === 'Squash').map((c) => c.id)

export const DAY = '2026-12-15'
const NEXT = '2026-12-16'
const MIN = 60_000
const iso = (ms) => new Date(ms).toISOString()
const m = (h, mm = 0) => h * 60 + mm
/** Club-local wall time on 15 December (EST) as an instant: pm(21, 55) is 9:55 PM. */
export const at = (h, mm = 0, ss = 0) => Date.UTC(2026, 11, 15, 5 + h, mm, ss)

/** Each TV as it would be set up: which page, whether it may show the digits, and how long
 *  before the end it starts. The keys are made up, in the shape of a real one. */
const key = (id) => `demo-${id}`.padEnd(43, 'x')
export const TVS = {
  reception: { path: '/reception', key: key('reception'), mode: 'code', leadMin: 5 },
  vestibule: { path: '/vestibule', key: key('vestibule'), mode: 'message', leadMin: 5 },
  outside: { path: '/outside', key: key('outside'), mode: 'message', leadMin: 5 },
  badminton: { path: '/badminton', key: key('badminton'), mode: 'code', leadMin: 0 },
  cricket: { path: '/cricket', key: key('cricket'), mode: 'code', leadMin: 0 },
}

/** The evening: a private hire on cricket lane 2 is the last thing, to 10 PM. record.mjs and
 *  check.mjs change it while a page is up. Two ways for it to go wrong, by TV: `off`, a screen
 *  whose closing screen is switched off on the platform, as a newly made key's is; `refused`, one
 *  the platform keeps the digits from because it could not write down that it was shown them. */
export const evening = () => ({ endsAt: at(22), digits: '1234567', lights: true, closing: true, unbooked: false, off: [], refused: [] })

export function closingAnswer(tv, now, e) {
  const among = (ids) => ids.some((id) => TVS[id] === tv)
  const from = (t) => e.endsAt - t.leadMin * MIN
  const start = from(tv)
  const until = e.endsAt + 15 * MIN
  const none = { v: 1, now: iso(now), nextPollMs: 60_000, closing: null }
  if (!e.closing || among(e.off) || now < e.endsAt - 20 * MIN || now >= until) return none
  const live = !!e.digits && now >= e.endsAt - 12 * MIN
  const here = live && tv.mode === 'code' && now >= start && !among(e.refused)
  // As the platform counts it: another TV has been given the digits, or will be on by this one's start.
  const elsewhere = live && Object.entries(TVS).some(([id, t]) => t.mode === 'code' && !e.off.includes(id)
    && (now >= start ? t !== tv && from(t) <= now && !e.refused.includes(id) : from(t) <= start))
  return {
    ...none,
    nextPollMs: now >= start - 5 * MIN ? 15_000 : 60_000,
    closing: {
      endsAt: iso(e.endsAt), from: iso(start), until: iso(until),
      lightsOffAt: e.lights ? iso(until) : null,
      // Codes end on whole hours: up to the hour after the end + 45 minutes.
      code: here ? { digits: e.digits, until: iso(Math.ceil((e.endsAt + 45 * MIN) / (60 * MIN)) * 60 * MIN) } : null,
      codeWhere: here ? 'here' : elsewhere ? 'other_screen' : 'none',
      tz: 'America/New_York', phone: '(484) 252-2523',
    },
  }
}

const hire = (date, courtId, from, to) => ({ date, courtId, from, to, kind: 'booking' })
const partner = (date, courtId, from, to, org, who) => ({ date, courtId, from, to, kind: 'programme', org, session: 'junior-coaching', who })
const BLOCKS = [
  hire(DAY, C2, m(21), m(22)),
  hire(DAY, C1, m(20), m(21, 30)),
  hire(DAY, B1, m(20, 30), m(21, 30)),
  ...[B2, B3].map((c) => partner(DAY, c, m(19, 30), m(21, 30), 'philadelphia-badminton', 'Philadelphia Badminton')),
  hire(DAY, SQ[0], m(20), m(21)),
  hire(NEXT, B2, m(7), m(8)),
  hire(NEXT, SQ[1], m(18), m(19)),
  ...[B1, B2, B3].map((c) => partner(NEXT, c, m(17, 30), m(19, 30), 'philadelphia-badminton', 'Philadelphia Badminton')),
  ...[C1, C2].map((c) => partner(NEXT, c, m(18), m(20), 'ccca', 'Chester County Cricket Academy')),
  hire(NEXT, C3, m(20), m(21)),
]
// Each sport's lights: 15 minutes after its own last booking.
const LIT = { cricket: at(22, 15), badminton: at(21, 45), squash: at(21, 15) }

function courtBoard(now) {
  const length = (n) => ({ available: true, maxCourts: 1, perCourt: 3_250 * n, totals: [3_250 * n], moves: [], why: null, qr: QR })
  const end = at(22)
  const offered = now >= end - 10 * MIN && now < end + 10 * MIN
  return {
    timeZone: 'America/New_York', days: [DAY, NEXT], courts: ALL_COURTS, blocks: BLOCKS,
    lights: {
      sports: Object.keys(LIT), now: iso(now),
      windows: Object.entries(LIT).map(([zone, off]) => ({ zone, on_at: iso(at(17)), off_at: iso(off) })),
      bridge: { reported_at: iso(now), zones: Object.entries(LIT).map(([zone, off]) => ({ zone, on: now < off, override: null })) },
    },
    extend: {
      now: iso(now), moves: [],
      offers: offered ? [{
        key: 'abcdefghjkm0', layout: 'one', state: 'open', date: DAY, end: m(22), endsAt: iso(end),
        opensAt: iso(end - 10 * MIN), closesAt: iso(end + 10 * MIN), basis: 'published', courts: [C2], qr: null,
        lengths: { m30: length(1), m60: length(2), m90: length(3) },
      }] : [],
    },
  }
}

/** `unbooked`: people on badminton 3 with no booking, so badminton and reception are asked to
 *  draw the live layout (presence-pure.ts). check.mjs sees that the closing screen wins. */
function presence(page, now, unbooked) {
  const court = (id, n, alert) => ({ court_id: id, label: `BADMINTON ${n}`, n, display: 'live', alert, reason: alert ? 'not_booked' : null, ended_at: null, snapshot: false })
  const live = { view: 'layout_b', banner: 'not_booked', courts: [court(B1, 1, false), court(B2, 2, false), court(B3, 3, true)] }
  return {
    v: 1, as: 'tv', page, mode: unbooked ? 'on' : 'off', fresh: true, shadow: false, handoff: false, snapshots: false, server_now: iso(now),
    sports: { badminton: unbooked ? live : { view: 'normal' }, cricket: { view: 'normal' } },
  }
}

/** One request to app.orangish.io: { status, body }. The two feeds that matter are keyed, as the
 *  real ones are: no board key, 401. */
export function platform(url, authorization, now, e) {
  const u = new URL(url)
  const tv = Object.values(TVS).find((t) => authorization === `Bearer ${t.key}`)
  switch (u.pathname) {
    case '/api/public/closing-screen': return tv ? { status: 200, body: closingAnswer(tv, now, e) } : { status: 401, body: { error: 'This screen is not authorised.' } }
    case '/api/public/court-board': return tv ? { status: 200, body: courtBoard(now) } : { status: 401, body: { error: 'This screen is not authorised.' } }
    case '/api/public/court-presence': return { status: 200, body: presence(u.searchParams.get('page'), now, e.unbooked) }
    case '/api/public/replay-status': return { status: 200, body: { on: false } }
    case '/api/public/screen-heartbeat': return { status: 204 }
    default: return { status: 404, body: { error: 'not in the demo' } }
  }
}
