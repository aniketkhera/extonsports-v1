// The faces the badminton TV's extend panel is measured in (orangish-app docs/court-extend.md
// §10.9). Each is a frozen clock, the blocks the board draws on the left, and the `extend` the
// platform would send — in the §7.3 schema, as lib/court-extend-offers.ts buildFeed writes it.
//
// The six T−7 faces are the 2026-11-02 fit check's (mockups/tvb.mjs, same names, same blocks,
// same prices); the rest are the faces §10.9 says were never measured: red from the end to the
// close, PAYMENT IN PROGRESS, the move face before payment and MOVE TO COURT 3 after it, and the
// contract's AGREED RATE.

export const B1 = '966f0e16-352d-4d08-9ab2-7bd89f3e6026'
export const B2 = '94c9d73e-4e4f-4673-8ba6-02d7b80f60c2'
export const B3 = 'be58cf03-6fa8-4539-a323-be7008c44b85'
const SPORT = 'badminton-sport'
export const COURTS = [
  { id: B1, sport: 'Badminton', sportId: SPORT, name: 'BADMINTON 1', label: '1' },
  { id: B2, sport: 'Badminton', sportId: SPORT, name: 'BADMINTON 2', label: '2' },
  { id: B3, sport: 'Badminton', sportId: SPORT, name: 'BADMINTON 3', label: '3' },
]

const m = (h, mm = 0) => h * 60 + mm
// Club-local wall time → instant. November 2026 is EST (UTC−5) throughout.
const at = (day, min) => { const [y, mo, d] = day.split('-').map(Number); return Date.UTC(y, mo - 1, d, 5, 0) + min * 60_000 }
// Names off, as the badminton TV is keyed (Q12): a private hire carries no holder, so it reads PRIVATE.
const bk = (day, court, from, to) => ({ date: day, courtId: court, from, to, kind: 'booking' })
const pba = (day, court, from, to) => ({ date: day, courtId: court, from, to, kind: 'programme', org: 'philadelphia-badminton', session: 'junior-coaching', who: 'Philadelphia Badminton' })
const SUN = '2026-11-08', WED = '2026-11-11', FRI = '2026-11-13'
const pbaSun = [B1, B2, B3].map((c) => pba(SUN, c, m(16), m(18)))

/** A length as the platform sends it: totals[i] = per × (i + 1), every court costing the same. */
const len = (per, max, extra = {}) => ({ per, max, ...extra })
/** A length no longer for sale on a committed offer, with the platform's reason. */
const gone = (why) => ({ gone: why })
/** One offer: its courts, end, lengths and anything else that differs. */
const off = (courts, end, m30, m60, extra = {}) => ({ courts, end, m30, m60, ...extra })

const one = (extra = {}) => off([B2], m(14), len(2250, 1), len(4500, 1), extra)
const three = (extra = {}) => off([B1, B2, B3], m(14), len(2250, 3), len(4500, 2, { why: 'Court 1 booked at 2:30 PM' }), extra)
const two = (extra = [{}, {}]) => [
  off([B1], m(14), len(2250, 1), len(4500, 1), extra[0]),
  off([B2, B3], m(14), len(2250, 2), len(4500, 2), extra[1]),
]
const threeG = (extra = [{}, {}, {}]) => [B1, B2, B3].map((c, i) => off([c], m(14), len(2250, 1), len(4500, 1), extra[i]))
const mv = (from, to) => ({ moves: [{ from, to }] })
const contract = { basis: 'contract' }
const paying = { state: 'paying' }

const oneBlocks = [bk(SUN, B1, m(12, 30), m(15)), bk(SUN, B2, m(13), m(14)), ...pbaSun]
const threeBlocks = [bk(SUN, B1, m(13), m(14)), bk(SUN, B2, m(13), m(14)), bk(SUN, B3, m(13), m(14)), bk(SUN, B1, m(14, 30), m(15, 30)), ...pbaSun]
const twoBlocks = [bk(SUN, B1, m(13), m(14)), bk(SUN, B2, m(12, 30), m(14)), bk(SUN, B3, m(12, 30), m(14)), ...pbaSun]
const threeGBlocks = [bk(SUN, B1, m(13), m(14)), bk(SUN, B2, m(12), m(14)), bk(SUN, B3, m(12, 30), m(14)), ...pbaSun]
// The move: Court 2 is booked from the end by somebody else, Court 3 is free.
const moveBlocks = [bk(SUN, B1, m(12, 30), m(15)), bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), ...pbaSun]
const move60Blocks = [bk(SUN, B1, m(12, 30), m(15)), bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14, 30), m(15, 30)), ...pbaSun]
const twoMoveBlocks = [bk(SUN, B1, m(13), m(14)), bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), ...pbaSun]

// The approved mock-up's 'three' after its first scan: the hour paid on Courts 2 + 3 (the
// extensions on the left), Court 1 booked by others at 2:30, so Court 1 has 30 min left.
const halfBlocks = [...threeBlocks, bk(SUN, B2, m(14), m(15)), bk(SUN, B3, m(14), m(15))]
const twoHalfBlocks = [...twoBlocks, bk(SUN, B1, m(14, 30), m(15, 30))]
const threeGHalfBlocks = [...threeGBlocks, bk(SUN, B1, m(14, 30), m(15, 30))]
const c1 = 'Court 1 booked at 2:30 PM'

const T7 = [13, 53], T2 = [14, 2]

/** name → { day, clock [h, mm], blocks, offers, moves?, measured? } */
export const SCENARIOS = {
  // ── The six measured on 2026-11-02 (tvb.mjs) ───────────────────────────────
  one: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one()] },
  three: { day: SUN, clock: T7, blocks: threeBlocks, offers: [three()] },
  // Weekday, across the 5 PM peak edge: 4:30–5:00 $20 a court; 4:30–5:30 $20 + $22.50.
  edge: { day: WED, clock: [16, 23], blocks: [bk(WED, B1, m(15, 30), m(16, 30)), bk(WED, B2, m(15, 30), m(16, 30))], offers: [off([B1, B2], m(16, 30), len(2000, 2), len(4250, 2))] },
  // Longest strings: three courts, 10 PM, two-digit hours.
  late: { day: FRI, clock: [21, 53], blocks: [B1, B2, B3].map((c) => bk(FRI, c, m(20, 30), m(22))), offers: [off([B1, B2, B3], m(22), len(2000, 3), len(4000, 3))] },
  twoGroups: { day: SUN, clock: T7, blocks: twoBlocks, offers: two() },
  threeGroups: { day: SUN, clock: T7, blocks: threeGBlocks, offers: threeG() },

  // ── Red, from the end to the close (T+2) ───────────────────────────────────
  oneRed: { day: SUN, clock: T2, blocks: oneBlocks, offers: [one()] },
  threeRed: { day: SUN, clock: T2, blocks: threeBlocks, offers: [three()] },
  lateRed: { day: FRI, clock: [22, 2], blocks: [B1, B2, B3].map((c) => bk(FRI, c, m(20, 30), m(22))), offers: [off([B1, B2, B3], m(22), len(2000, 3), len(4000, 3))] },
  twoGroupsRed: { day: SUN, clock: T2, blocks: twoBlocks, offers: two() },
  threeGroupsRed: { day: SUN, clock: T2, blocks: threeGBlocks, offers: threeG() },

  // ── PAYMENT IN PROGRESS, codes still up ────────────────────────────────────
  onePaying: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one(paying)] },
  onePayingEnded: { day: SUN, clock: T2, blocks: oneBlocks, offers: [one(paying)] },
  threePaying: { day: SUN, clock: T7, blocks: threeBlocks, offers: [three(paying)] },
  twoGroupsPaying: { day: SUN, clock: T2, blocks: twoBlocks, offers: two([{}, paying]) },
  threeGroupsPaying: { day: SUN, clock: T7, blocks: threeGBlocks, offers: threeG([{}, paying, {}]) },

  // ── The move, before payment (Q20) ─────────────────────────────────────────
  oneMove: { day: SUN, clock: T7, blocks: moveBlocks, offers: [one({ m30: len(2250, 1, mv(B2, B3)), m60: len(4500, 1, mv(B2, B3)) })] },
  oneMoveRed: { day: SUN, clock: T2, blocks: moveBlocks, offers: [one({ m30: len(2250, 1, mv(B2, B3)), m60: len(4500, 1, mv(B2, B3)) })] },
  oneMoveHour: { day: SUN, clock: T7, blocks: move60Blocks, offers: [one({ m60: len(4500, 1, mv(B2, B3)) })] },
  threeMove: { day: SUN, clock: T7, blocks: [bk(SUN, B1, m(13), m(14)), bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), ...pbaSun], offers: [off([B1, B2], m(14), len(2250, 2, mv(B2, B3)), len(4500, 2, mv(B2, B3)))] },
  twoGroupsMove: { day: SUN, clock: T7, blocks: twoMoveBlocks, offers: [off([B1], m(14), len(2250, 1), len(4500, 1)), off([B2], m(14), len(2250, 1, mv(B2, B3)), len(4500, 1, mv(B2, B3)))] },

  // ── After payment: MOVE TO COURT 3 on the left, no offer (§9e E4) ─────────
  // Court 2's group paid to carry on on Court 3; the next group is on Court 2.
  movedPaid: { day: SUN, clock: T2, blocks: [bk(SUN, B1, m(12, 30), m(15)), bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), bk(SUN, B3, m(14), m(15)), ...pbaSun], offers: [], moves: [{ date: SUN, at: m(14), from: B2, to: B3 }] },
  // The same with nothing else on, so the entries are drawn big.
  movedPaidBig: { day: SUN, clock: T2, blocks: [bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), ...pbaSun], offers: [], moves: [{ date: SUN, at: m(14), from: B2, to: B3 }] },
  // The longest time in the line: MOVE TO COURT 3 AT 10:30.
  movedPaidBigLate: { day: FRI, clock: [22, 32], blocks: [bk(FRI, B2, m(21, 30), m(22, 30)), bk(FRI, B2, m(22, 30), m(23, 30))], offers: [], moves: [{ date: FRI, at: m(22, 30), from: B2, to: B3 }] },

  // ── A contract (Q4): AGREED RATE ───────────────────────────────────────────
  oneContract: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one({ ...contract, m30: len(1500, 1), m60: len(3000, 1) })] },
  oneContractRed: { day: SUN, clock: T2, blocks: oneBlocks, offers: [one({ ...contract, m30: len(1500, 1), m60: len(3000, 1) })] },
  threeContract: { day: SUN, clock: T7, blocks: threeBlocks, offers: [three(contract)] },
  twoGroupsContract: { day: SUN, clock: T7, blocks: twoBlocks, offers: two([contract, {}]) },
  threeGroupsContract: { day: SUN, clock: T7, blocks: threeGBlocks, offers: threeG([{}, {}, contract]) },

  // ── One length left on a committed offer (Q15's second scan, Q8's open Checkout) ──
  // Review of #171: the platform keeps a committed offer with one length; the other is drawn
  // as its reason, with no code and no price. Open and paying, in every layout.
  oneHalf: { day: SUN, clock: T7, blocks: halfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1))] },
  oneHalfPaying: { day: SUN, clock: T7, blocks: halfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1), paying)] },
  oneHalfRed: { day: SUN, clock: T2, blocks: halfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1))] },
  threeHalf: { day: SUN, clock: T7, blocks: threeBlocks, offers: [off([B1, B2, B3], m(14), len(2250, 3), gone(c1))] },
  threeHalfPaying: { day: SUN, clock: T7, blocks: threeBlocks, offers: [off([B1, B2, B3], m(14), len(2250, 3), gone(c1), paying)] },
  twoGroupsHalf: { day: SUN, clock: T7, blocks: twoHalfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1)), off([B2, B3], m(14), len(2250, 2), len(4500, 2))] },
  twoGroupsHalfPaying: { day: SUN, clock: T7, blocks: twoHalfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1), paying), off([B2, B3], m(14), len(2250, 2), len(4500, 2))] },
  threeGroupsHalf: { day: SUN, clock: T7, blocks: threeGHalfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1)), ...threeG().slice(1)] },
  threeGroupsHalfPaying: { day: SUN, clock: T7, blocks: threeGHalfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1), paying), ...threeG().slice(1)] },

  // ── 2026-11-15: three lengths (30, 60, 90), the countdown, end + 10 (§17) ──────────
  one90: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one({ m90: len(6750, 1) })] },
  one90Red: { day: SUN, clock: T2, blocks: oneBlocks, offers: [one({ m90: len(6750, 1) })] },
  one90Paying: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one({ ...paying, m90: len(6750, 1) })] },
  one90Move: { day: SUN, clock: T7, blocks: move60Blocks, offers: [one({ m60: len(4500, 1, mv(B2, B3)), m90: len(6750, 1, mv(B2, B3)) })] },
  one90Contract: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one({ ...contract, m30: len(1500, 1), m60: len(3000, 1), m90: len(4500, 1) })] },
  one90Half: { day: SUN, clock: T7, blocks: halfBlocks, offers: [off([B1], m(14), len(2250, 1), gone(c1), { m90: gone(c1) })] },
  three90: { day: SUN, clock: T7, blocks: threeBlocks, offers: [three({ m90: len(6750, 2, { why: c1 }) })] },
  three90Red: { day: SUN, clock: T2, blocks: threeBlocks, offers: [three({ m90: len(6750, 2, { why: c1 }) })] },
  late90: { day: FRI, clock: [21, 53], blocks: [B1, B2, B3].map((c) => bk(FRI, c, m(20, 30), m(22))), offers: [off([B1, B2, B3], m(22), len(2000, 3), len(4000, 3), { m90: len(6000, 3) })] },
  twoGroups90: { day: SUN, clock: T7, blocks: twoBlocks, offers: two([{ m90: len(6750, 1) }, { m90: len(6750, 2) }]) },
  threeGroups90: { day: SUN, clock: T7, blocks: threeGBlocks, offers: threeG([{ m90: len(6750, 1) }, { m90: len(6750, 1) }, { m90: len(6750, 1) }]) },
  // The old window still draws (a platform not yet deployed).
  oneTail5: { day: SUN, clock: T7, blocks: oneBlocks, offers: [one({ tail5: true })] },
  // Review of #740: lengths moving to DIFFERENT courts, red, at the first second (the longest
  // countdown "10:00"). 30 min to Court 1, the hour and 90 min to Court 3.
  oneMoveSplitRed: { day: SUN, clock: [14, 0], blocks: moveBlocks, offers: [one({ m30: len(2250, 1, mv(B2, B1)), m60: len(4500, 1, mv(B2, B3)), m90: len(6750, 1, mv(B2, B3)) })] },
  oneMoveSplit: { day: SUN, clock: T7, blocks: moveBlocks, offers: [one({ m30: len(2250, 1, mv(B2, B1)), m60: len(4500, 1, mv(B2, B3)), m90: len(6750, 1, mv(B2, B3)) })] },
}

/** The instant a scenario's clock reads. */
export const instantOf = (s) => at(s.day, s.clock[0] * 60 + s.clock[1])

/**
 * The court-board answer for a scenario, with `extend` built the way the platform builds it:
 * the layout picked from the offers (pickLayout), codes per length or one per offer, totals
 * from the per-court price, window end − 10 … end + 5. `qrFor(text)` is the platform's
 * encoder (see fit.mjs). Returns the payload and the code texts the panel should show.
 */
export function payload(name, s, qrFor) {
  const now = instantOf(s)
  const layout = s.offers.length >= 3 ? 'cards-one-code' : s.offers.length === 2 ? 'cards' : (s.offers[0]?.courts.length ?? 0) > 1 ? 'multi' : 'one'
  const texts = []
  let n = 0
  const code = () => {
    // Deterministic 8-character codes from the alphabet, per scenario and offer.
    const A = '0123456789abcdefghjkmnpqrstvwxyz'
    let h = 2166136261
    for (const ch of `${name}:${n++}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
    let s = ''
    for (let i = 0; i < 8; i++) { s += A[h & 31]; h = Math.imul(h ^ (h >>> 5), 2654435761) >>> 0 }
    return s
  }
  const keyOf = (i) => `${'abcdefghjkmn'.slice(0, 11)}${'0123456789'[i]}`
  const offers = s.offers.map((o, i) => {
    const c = code()
    const url = (L) => `https://app.orangish.io/x/${c}${L ? `/${L}` : ''}`
    const endsAt = at(s.day, o.end)
    const length = (l, L) => {
      // Not for sale: exactly the platform's lengthFeed for an unavailable length, and no code.
      if (l.gone) return { available: false, maxCourts: 0, perCourt: null, totals: [], moves: [], why: l.gone, qr: null }
      const q = layout === 'cards-one-code' ? null : qrFor(url(L))
      // The TV draws 90 min only on `one` (extend-feed.ts panelFace, 2026-11-15): elsewhere its
      // code is sent but never on the wall, so it is not expected back from the screenshot.
      if (q && (L !== 90 || layout === 'one')) texts.push(url(L))
      return {
        available: true, maxCourts: l.max, perCourt: l.per,
        totals: Array.from({ length: l.max }, (_, k) => l.per * (k + 1)),
        moves: l.moves ?? [], why: l.why ?? null, qr: q,
      }
    }
    const qr = layout === 'cards-one-code' ? qrFor(url()) : null
    if (qr) texts.push(url())
    return {
      key: keyOf(i), layout, state: o.state ?? 'open', date: s.day, end: o.end,
      // end + 10 since 2026-11-15 (orangish-app docs/court-extend.md §17); `tail5` keeps the old window.
      endsAt: new Date(endsAt).toISOString(), opensAt: new Date(endsAt - 600_000).toISOString(), closesAt: new Date(endsAt + (o.tail5 ? 300_000 : 600_000)).toISOString(),
      basis: o.basis ?? 'published', courts: o.courts, qr,
      lengths: o.m90 ? { m30: length(o.m30, 30), m60: length(o.m60, 60), m90: length(o.m90, 90) } : { m30: length(o.m30, 30), m60: length(o.m60, 60) },
    }
  })
  return {
    texts,
    body: {
      timeZone: 'America/New_York',
      days: [s.day],
      courts: COURTS,
      blocks: s.blocks,
      lights: { sports: ['badminton'], now: new Date(now).toISOString(), windows: [], bridge: { reported_at: new Date(now).toISOString(), zones: [{ zone: 'badminton', on: true, override: null }] } },
      extend: { now: new Date(now).toISOString(), offers, moves: s.moves ?? [] },
    },
  }
}

// ── THE UNBOOKED-COURT TAKEOVER (2026-12-12): layout B and reception's weighted grid ──────────
// Measured by unbooked.mjs (not fit.mjs, which is the extend panel's). Each is a page, a frozen
// club-local clock, the keyed court board's blocks, and a ?presenceFixture= (app/components/
// presence-fixtures.ts: the platform's C4 answer, built against the page's own clock and read
// through the same strict parser as a real one; fixtures run only on a preview or on this machine).
// Court ids are Exton's real ones (the public court feed, 2026-12-12).

export const C1 = '93a05cd1-a78a-42d7-930e-06910ed14ace'
export const C2 = '60aded5f-54b7-41ae-b5c9-4cb0d9a7f0e7'
export const C3 = 'c1ffc1ac-62c3-4e10-9b01-ebd033c2049d'
const Q = ['88dd30a9-80d7-4aba-b8e5-1749e502f600', '3ab5b393-add2-4987-9d75-67bdf17c8c46', '03b23661-f53d-4bfa-a9fa-94fcb5029503', '963c71e7-d734-409a-bdbb-d368ac328e05']
export const ALL_COURTS = [
  ...COURTS,
  ...[C1, C2, C3].map((id, i) => ({ id, sport: 'Cricket', sportId: 'cricket-sport', name: `CRICKET ${i + 1}`, label: String(i + 1) })),
  ...Q.map((id, i) => ({ id, sport: 'Squash', sportId: 'squash-sport', name: `SQUASH ${i + 1}`, label: String(i + 1) })),
]
const ccca = (day, court, from, to) => ({ date: day, courtId: court, from, to, kind: 'programme', org: 'ccca', session: 'junior-coaching', who: 'Chester County Cricket Academy' })
const st = (day, court, from, to) => ({ date: day, courtId: court, from, to, kind: 'programme', org: 'squashtigers', session: 'junior-coaching', who: 'SquashTigers' })
// December 2026 is EST too, so `at` above holds.
const SAT = '2026-12-12', MON = '2026-12-14'
const satBlocks = [bk(SAT, B1, m(12, 30), m(14, 30)), bk(SAT, B2, m(17), m(18)), bk(SAT, Q[0], m(13), m(14)), st(SAT, Q[1], m(13), m(14, 30)), bk(SAT, C1, m(15), m(16))]
const monBlocks = [bk(MON, C1, m(19, 30), m(21)), bk(MON, C2, m(19), m(20)), bk(MON, C3, m(21), m(22)), bk(MON, B1, m(19), m(21)), ccca(MON, C1, m(21), m(22)), bk(MON, Q[2], m(19, 30), m(20, 30))]
// Lane 1's booking ends at 8:15 with another group next on it: OFF LANE IN 4 MIN at 8:11.
const monNudgeBlocks = [bk(MON, C1, m(19, 15), m(20, 15)), bk(MON, C1, m(20, 15), m(21, 15)), bk(MON, C2, m(19), m(20)), bk(MON, B1, m(19), m(21))]
// Court 2's group paid to carry on on Court 3 from 2:00; the next group is on Court 2 (§9e E4).
const moveBlocks2 = [bk(SUN, B2, m(13), m(14)), bk(SUN, B2, m(14), m(15)), bk(SUN, B3, m(14), m(15))]

/** name → { path, fixture, day, clock, blocks, moves?, expect? } */
export const UNBOOKED = {
  // The approved mock-up: Badminton 1 booked, people on 2 and 3.
  badmintonMockup: { path: '/badminton', fixture: 'badminton-b2-b3', day: SAT, clock: [13, 11], blocks: satBlocks, expect: ['These courts aren’t booked right now', 'BOOKED', '12:30 – 2:30 PM'] },
  badmintonStatic: { path: '/badminton', fixture: 'badminton-b2', day: SAT, clock: [13, 11], blocks: satBlocks },
  badmintonAll3: { path: '/badminton', fixture: 'badminton-all-3', day: SAT, clock: [16, 40], blocks: [] },
  badmintonMixed: { path: '/badminton', fixture: 'badminton-mixed', day: SAT, clock: [13, 11], blocks: satBlocks, expect: ['More courts are in use than are booked right now'] },
  // The card of the group that paid to move says where to go, never TIME UP.
  badmintonMove: { path: '/badminton', fixture: 'badminton-b1', day: SUN, clock: [14, 2], blocks: moveBlocks2, moves: [{ date: SUN, at: m(14), from: B2, to: B3 }], expect: ['MOVE TO COURT 3 AT 2:00', 'NEXT GROUP AT 2 PM'], refuse: ['TIME UP'] },
  badmintonThanks: { path: '/badminton', fixture: 'thank-you', day: SAT, clock: [13, 11], blocks: satBlocks, expect: ['THANK YOU', 'for respecting your time slot'] },
  cricketOverstay: { path: '/cricket', fixture: 'cricket-overstay-lane2', day: MON, clock: [20, 8], blocks: monBlocks, expect: ['Lane 2’s time ended at 8:00 PM', 'TIME ENDED 8:00 PM'] },
  cricketOverstay2: { path: '/cricket', fixture: 'cricket-overstay-2', day: MON, clock: [20, 9], blocks: monBlocks },
  cricketMixed: { path: '/cricket', fixture: 'cricket-mixed', day: MON, clock: [20, 8], blocks: monBlocks },
  cricketWalkin: { path: '/cricket', fixture: 'cricket-overstay-and-walkin', day: MON, clock: [20, 7], blocks: monBlocks },
  // Lane 3 is a card with its booking 52 minutes away: a plain card, never "UP NEXT".
  cricketPlainCard: { path: '/cricket', fixture: 'cricket-not-booked', day: MON, clock: [20, 8], blocks: monBlocks, refuse: ['UP NEXT'] },
  receptionBadminton: { path: '/reception', fixture: 'reception-badminton', day: SAT, clock: [13, 11], blocks: satBlocks },
  receptionCricket: { path: '/reception', fixture: 'reception-cricket', day: MON, clock: [20, 8], blocks: monBlocks },
  // The cricket box's ON NOW strip keeps the board's countdown through layout B (design 8.3).
  receptionCricketNudge: { path: '/reception', fixture: 'reception-cricket', day: MON, clock: [20, 11], blocks: monNudgeBlocks, expect: ['OFF LANE IN 4 MIN'] },
  receptionBoth: { path: '/reception', fixture: 'reception-both', day: MON, clock: [20, 8], blocks: [...monBlocks, bk(MON, B2, m(20), m(21))] },
  receptionThanks: { path: '/reception', fixture: 'thank-you', day: MON, clock: [20, 8], blocks: monBlocks },
}

/** The keyed court board's answer for an UNBOOKED scenario (lights and paid moves as the keyed
 *  feed carries them; no offers, so nothing defers layout B). */
export function unbookedBoard(s) {
  const now = new Date(instantOf(s)).toISOString()
  return {
    timeZone: 'America/New_York',
    days: [s.day],
    courts: ALL_COURTS,
    blocks: s.blocks,
    lights: { sports: ['badminton'], now, windows: [], bridge: { reported_at: now, zones: [{ zone: 'badminton', on: true, override: null }] } },
    extend: { now, offers: [], moves: s.moves ?? [] },
  }
}
