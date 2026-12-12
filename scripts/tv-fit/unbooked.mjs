// The unbooked-court takeover, checked in a real browser against a running build of this site
// (2026-12-12; orangish-app docs/court-presence.md is the contract). Three parts:
//
//   fit         layout B, the thank-you face and reception's weighted grid (scenarios.mjs UNBOOKED)
//               at each size: nothing outside the takeover, no text cut, every box of reception's
//               grid (the widened one and the narrowed ones) holding its text, the words the owner
//               approved, no arrow glyph, never "infraction", the badminton band keeping its code.
//   functional  the REAL fetch path (court-presence routed, no fixtures): the hand-off and its URL,
//               no hand-off without the flag, the back-hold, a quick back counted as a failure, the
//               loop guard and its 30-minute hold, a 429, two strikes, a malformed answer, the
//               public pages asking nothing, fixtures ignored on the club's hostname and on a
//               production *.vercel.app alias, the owner's strip clear of the header, and his
//               expired token said so.
//   embed       the page framed by the box shell AT THE BOX'S OWN ORIGIN (Playwright routes
//               http://10.1.10.124:8091), as on the TV: esc-ready, every hole reported where it is
//               drawn, and a tile drawn over every hole whose court the box lists, including the
//               cricket lanes under the box's own Phase-0 fixture ids. The shell is the stand-in
//               (embed-harness.html), or with --shell the REAL court-watch shell
//               (orangish-cameras court-watch/static/unbooked.html), its config injected.
//
//   npm run build && npx next start -p 3437 -H 127.0.0.1
//   node scripts/tv-fit/unbooked.mjs [--base http://127.0.0.1:3437] [--out <dir>]
//        [--sizes 1280x720@1.5,1920x1080@1,960x540@4] [--only fit,functional,embed]
//        [--shell <path to court-watch/static/unbooked.html>] [scenario ...]
//
// Serve it from 127.0.0.1 or localhost: fixtures (and so `fit` and `embed`) run only on a preview
// build or on this machine (presence-pure.ts previewAllowed). Playwright comes from TV_FIT_FROM (a
// folder whose node_modules has it; default ~/orangish-app), as for fit.mjs. Nothing here reaches
// the platform, the box or a TV: every request to them is routed.
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { UNBOOKED, unbookedBoard, instantOf, B1, B2, B3, C2, C3 } from './scenarios.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v }
const base = opt('--base', 'http://127.0.0.1:3437').replace(/\/$/, '')
const out = opt('--out', join(process.env.TMPDIR || '/tmp', 'tv-fit-unbooked'))
const sizes = opt('--sizes', '1280x720@1.5,1920x1080@1,960x540@4').split(',').map((s) => {
  const [, w, h, dpr] = /^(\d+)x(\d+)@([\d.]+)$/.exec(s) || []
  if (!w) throw new Error(`bad size ${s}`)
  return { w: +w, h: +h, dpr: +dpr, tag: s.replace('@', 'at') }
})
const only = opt('--only', 'fit,functional,embed').split(',')
const shellPath = opt('--shell', null)
const names = args

const from = process.env.TV_FIT_FROM || join(homedir(), 'orangish-app')
const { chromium } = createRequire(join(from, 'package.json'))('playwright')

const KEY = 'f'.repeat(43)
const VTOK = 'v'.repeat(43)
const TAG = '1765563060000'
const BOX = 'http://10.1.10.124:8091'
const BOX_FIX = ['c0c0c0c0-0000-4000-8000-000000000001', 'c0c0c0c0-0000-4000-8000-000000000002', 'c0c0c0c0-0000-4000-8000-000000000003']
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-expose-headers': 'X-Taken-At' }
const ARROWS = /[←-⇿⟰-⟿⤀-⥿⬀-⬯➔-➿]/

const report = {}
let failed = 0
const line = (ok, tag, text) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${tag.padEnd(34)} ${text}`) }

/** The platform, the site's relays and the box, all routed. `presence(route, n, auth)` answers
 *  court-presence (the n-th request); unset, it is a 204 (a miss: the normal page). */
async function routeAll(ctx, { board, presence, box } = {}) {
  const seen = { presence: 0, auth: [] }
  await ctx.route('https://app.orangish.io/**', (route) => {
    const req = route.request()
    const u = req.url()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    if (u.includes('/api/public/court-board')) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(board) })
    if (u.includes('/api/public/court-presence/snapshot')) return route.fulfill({ status: 404, contentType: 'application/json', headers: CORS, body: '{"error":"No picture."}' })
    if (u.includes('/api/public/court-presence')) {
      seen.presence++
      const auth = req.headers().authorization || ''
      seen.auth.push(auth.replace(/[A-Za-z0-9_-]{43}$/, '<43>'))
      if (presence) return presence(route, seen.presence, auth)
    }
    return route.fulfill({ status: 204, headers: CORS }) // the heartbeat, fonts and anything else
  })
  await ctx.route('**/api/screen-version**', (r) => r.fulfill({ contentType: 'application/json', body: '{"version":"tv-fit"}' }))
  await ctx.route('**/api/court-slots**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(board) }))
  await ctx.route('**/api/live/status**', (r) => r.fulfill({ contentType: 'application/json', body: '{"live":false}' }))
  await ctx.route(`${BOX}/**`, box ?? ((r) => r.fulfill({ contentType: 'text/html', body: '<p>the unbooked shell</p>' })))
  return seen
}
const json = (route, status, body) => route.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) })

/** Hold the chip's breath at its brightest in every frame, so each run draws the same pixels. */
async function freeze(page) {
  for (const fr of page.frames()) {
    await fr.evaluate(() => document.getAnimations().filter((a) => /nb-glow/.test(a.animationName || '')).forEach((a) => { a.pause(); a.currentTime = 1600 })).catch(() => {})
  }
}

// ── fit ────────────────────────────────────────────────────────────────────────────────────
/** In the page: what layout B drew, and everything wrong with it. */
function measureB() {
  const bad = []
  const notes = []
  const r = (el) => el.getBoundingClientRect()
  const short = (el) => `${el.tagName.toLowerCase()} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48)}"`
  const roots = [...document.querySelectorAll('[data-unbooked-layout], [data-unbooked-thanks]')]
  const res = { viewport: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, drawn: roots.map((e) => e.dataset.unbookedLayout ?? 'thank-you') }
  if (!roots.length) bad.push('neither layout B nor the thank-you face is drawn')
  /** Cut: a leaf whose text runs past its own clipped box, or a clipped one-line box (FitLine)
   *  still wider than itself. An ellipsis is on purpose (a long holder's name): noted. */
  const cut = (el) => {
    const cs = getComputedStyle(el)
    if (cs.overflow === 'visible' && cs.overflowX === 'visible') return
    const leaf = el.children.length === 0 && el.textContent.trim()
    const oneLine = cs.whiteSpace === 'nowrap' && el.textContent.trim()
    if (!(leaf || oneLine) || el.scrollWidth <= el.clientWidth + 1) return
    if (cs.textOverflow === 'ellipsis') notes.push(`${short(el)} ellipsized`)
    else bad.push(`${short(el)} CUT (${el.scrollWidth} > ${el.clientWidth})`)
  }
  for (const root of roots) {
    const b = r(root)
    for (const el of root.querySelectorAll('*')) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue
      const e = r(el)
      if (!e.width && !e.height) continue
      if (e.left < b.left - 0.5 || e.right > b.right + 0.5 || e.top < b.top - 0.5 || e.bottom > b.bottom + 0.5) bad.push(`${short(el)} OUTSIDE the takeover`)
      cut(el)
    }
    res.text = (res.text ?? '') + ' ' + root.innerText.replace(/\s+/g, ' ')
  }
  /* Reception: every box of the weighted grid, the takeover's and the narrowed ones. */
  let grid = roots[0]?.parentElement
  while (grid && getComputedStyle(grid).display !== 'grid') grid = grid.parentElement
  if (grid) {
    res.columns = getComputedStyle(grid).gridTemplateColumns
    res.boxes = [...grid.children].map((box) => {
      const g = r(box)
      for (const el of box.querySelectorAll('*')) {
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue
        const e = r(el)
        if (!e.width && !e.height) continue
        if (e.right > g.right + 0.5 || e.left < g.left - 0.5) bad.push(`${short(el)} runs past its box`)
        else if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && e.left + el.scrollWidth > g.right + 0.5 && getComputedStyle(el).textOverflow !== 'ellipsis') bad.push(`${short(el)} CUT by its box`)
        cut(el)
      }
      return Math.round(g.width)
    })
  }
  res.tiles = [...document.querySelectorAll('[data-unbooked-court]')].map((t) => {
    const e = r(t)
    return { court: t.dataset.unbookedCourt.slice(0, 8), card: !!t.dataset.card, alert: t.dataset.alert === 'true', w: Math.round(e.width), h: Math.round(e.height) }
  })
  for (const t of res.tiles) if (t.h < 60 || t.w < 60) bad.push(`a tile is ${t.w}x${t.h}`)
  const seen = (el) => !!el && el.checkVisibility({ visibilityProperty: true })
  res.bandQr = seen(document.querySelector('img[src="/reception/book-qr.svg"]'))
  res.musicQr = seen(document.querySelector('img[src="/reception/music-qr.svg"]'))
  res.gap = !!document.querySelector('[data-band-gap="true"]')
  res.bad = bad
  res.notes = notes
  return res
}

async function fit(browser) {
  for (const size of sizes) {
    mkdirSync(join(out, size.tag), { recursive: true })
    for (const [name, s] of Object.entries(UNBOOKED)) {
      if (names.length && !names.includes(name)) continue
      const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.dpr, timezoneId: 'America/New_York' })
      const page = await ctx.newPage()
      const errs = []
      page.on('pageerror', (e) => errs.push(e.message))
      await routeAll(ctx, { board: unbookedBoard(s) })
      const t = instantOf(s)
      await ctx.clock.install({ time: t - 2000 })
      await page.goto(`${base}${s.path}?presenceFixture=${s.fixture}#k=${KEY}`, { waitUntil: 'load' })
      await ctx.clock.runFor(2500)
      await page.waitForTimeout(1500)
      await ctx.clock.runFor(1000)
      await page.waitForTimeout(600)
      await freeze(page)
      const m = await page.evaluate(measureB)
      for (const w of s.expect ?? []) if (!m.text?.includes(w)) m.bad.push(`does not say "${w}"`)
      for (const w of s.refuse ?? []) if (m.text?.includes(w)) m.bad.push(`says "${w}"`)
      if (ARROWS.test(m.text ?? '')) m.bad.push('an arrow glyph on screen')
      if (/infraction/i.test(m.text ?? '')) m.bad.push('"infraction" on screen')
      if (s.path === '/badminton' && m.drawn.includes('badminton') && !m.bandQr && !m.gap) m.bad.push('the band lost its booking code under layout B')
      if (errs.length) m.bad.push(...errs.map((e) => `page error: ${e}`))
      const file = join(out, size.tag, `${name}.png`)
      await page.screenshot({ path: file })
      m.png = file
      delete m.text
      report[`fit/${size.tag}/${name}`] = m
      line(!m.bad.length, `fit ${size.tag} ${name}`, `${m.drawn.join('+') || '-'} ${m.columns ? `grid ${m.columns} ` : ''}tiles ${m.tiles.map((x) => `${x.card ? 'card' : x.alert ? 'hot' : 'live'} ${x.w}x${x.h}`).join(', ')}${m.notes.length ? ` (${m.notes.length} ellipsized)` : ''}${m.bad.length ? `\n     ${m.bad.join('\n     ')}` : ''}`)
      await ctx.close()
    }
  }
}

// ── functional ─────────────────────────────────────────────────────────────────────────────
const T0 = Date.parse('2026-12-12T13:11:00-05:00')
const FEED = { timeZone: 'America/New_York', days: ['2026-12-12'], courts: [B1, B2, B3].map((id, i) => ({ id, sport: 'Badminton', sportId: 'b', name: `BADMINTON ${i + 1}`, label: String(i + 1) })), blocks: [{ date: '2026-12-12', courtId: B1, from: 750, to: 870, kind: 'booking' }] }
const reply = ({ handoff = true, as = 'tv' } = {}) => ({
  v: 1, server_now: new Date().toISOString(), as, page: 'badminton', mode: 'on', fresh: true, shadow: false,
  sports: { badminton: { view: 'layout_b', banner: 'not_booked', thanks_until: null, courts: [
    { court_id: B1, label: 'BADMINTON 1', n: 1, display: 'card' },
    { court_id: B2, label: 'BADMINTON 2', n: 2, display: 'live', alert: true, reason: 'not_booked', ended_at: null, snapshot: false },
    { court_id: B3, label: 'BADMINTON 3', n: 3, display: 'live', alert: false, reason: null, ended_at: null, snapshot: false },
  ] } },
  handoff: as === 'tv' && handoff, snapshots: false,
  ...(as === 'viewer' ? { paused: [], owner: { report_age_s: 4, courts: [{ court_id: B2, label: 'BADMINTON 2', sport: 'badminton', state: 'showing', state_s: 214, readable: true, persons: 3, empty_s: 0, watch: true }] } } : {}),
})

async function openTv(browser, { path = '/badminton', hash = `#k=${KEY}`, status = () => 200, handoff = true, as = 'tv', seed = null, viewport = { width: 1280, height: 720 } } = {}) {
  const ctx = await browser.newContext({ viewport, timezoneId: 'America/New_York' })
  const page = await ctx.newPage()
  const seen = await routeAll(ctx, { board: FEED, presence: (route, n) => { const st = status(n); return st === 200 ? json(route, 200, reply({ handoff, as })) : json(route, st, { error: 'x' }) } })
  if (seed) await ctx.addInitScript(([origin, s]) => { if (location.origin === origin) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) }, [base, seed])
  await ctx.clock.install({ time: T0 })
  await page.goto(`${base}${path}${hash}`)
  await page.waitForTimeout(1500)
  return { ctx, page, seen }
}
const drawn = (page) => page.evaluate(() => !!document.querySelector('[data-unbooked-layout]')).catch(() => null)
const store = (page, k) => page.evaluate((key) => localStorage.getItem(key), k).catch(() => null)
const step = async (page, ms) => { await page.context().clock.runFor(ms).catch(() => {}); await page.waitForTimeout(500) }
const onSite = (page) => page.url().startsWith(base)

async function functional(browser) {
  const res = {}
  const check = (name, ok, detail) => { res[name] = detail; line(ok, `functional ${name}`, JSON.stringify(detail)) }
  {
    const { ctx, page, seen } = await openTv(browser, { path: `/badminton?k=${TAG}` })
    await step(page, 500)
    const first = await drawn(page)
    await step(page, 3500)
    const url = page.url().replace(KEY, '<key>')
    check('handoff', first && url === `${BOX}/tv/unbooked/badminton?k=${TAG}#k=<key>` && seen.auth[0] === 'Bearer <43>', { drawnFirst: first, url, auth: seen.auth[0] })
    await ctx.close()
  }
  {
    const { ctx, page } = await openTv(browser, { handoff: false })
    await step(page, 500); await step(page, 5000)
    const d = { drawn: await drawn(page), stayed: onSite(page) }
    check('noHandoffWithoutTheFlag', d.drawn && d.stayed, d)
    await ctx.close()
  }
  {
    const { ctx, page } = await openTv(browser, { path: `/badminton?unbooked=back&k=${TAG}` })
    await step(page, 500); await step(page, 5000)
    const d = { drawn: await drawn(page), stayed: onSite(page), url: page.url().replace(KEY, '<key>'), hold: (await store(page, 'exton-unbooked-back-at')) !== null }
    for (let i = 0; i < 12 && onSite(page); i++) await step(page, 10_000)
    d.afterHold = page.url().replace(KEY, '<key>')
    // The URL keeps the launch tag; `unbooked` goes, and readKey wipes #k= (kept in localStorage).
    check('backHold', d.drawn && d.stayed && d.hold && /\/badminton\?k=\d+$/.test(d.url) && d.afterHold.startsWith(BOX), d)
    await ctx.close()
  }
  {
    // The shell came back 20 s after the hand-off (it never got ready): a failure, the hand-off unclean.
    const log = JSON.stringify([{ at: T0 - 20_000, back: false }])
    const { ctx, page } = await openTv(browser, { path: `/badminton?unbooked=back&k=${TAG}`, seed: { 'exton-unbooked-handoffs': log } })
    await step(page, 500)
    const d = { fails: await store(page, 'exton-unbooked-fails'), log: await store(page, 'exton-unbooked-handoffs'), stayed: onSite(page) }
    check('quickBackIsAFailure', d.fails === '1' && /"back":false/.test(d.log ?? '') && d.stayed, d)
    await ctx.close()
  }
  {
    // Two unclean hand-offs in the last 10 minutes (a keeper reopen): it stays, and for 30 minutes.
    const log = JSON.stringify([{ at: T0 - 5 * 60_000, back: false }, { at: T0 - 2 * 60_000, back: false }])
    const { ctx, page } = await openTv(browser, { seed: { 'exton-unbooked-handoffs': log } })
    await step(page, 500); await step(page, 5000)
    const until = Number(await store(page, 'exton-unbooked-loop-until'))
    for (let i = 0; i < 6; i++) await step(page, 2 * 60_000) // 12 minutes on: the 10-minute window has passed
    const d = { drawn: await drawn(page), stayed: onSite(page), loopHoldMin: Math.round((until - T0) / 60_000) }
    check('loopGuardHolds30Min', d.drawn && d.stayed && d.loopHoldMin >= 29 && d.loopHoldMin <= 31, d)
    await ctx.close()
  }
  {
    const { ctx, page } = await openTv(browser, { handoff: false, status: (n) => (n >= 2 ? 429 : 200) })
    await step(page, 500)
    const d = { first: await drawn(page) }
    await step(page, 10_000)
    d.afterOne429 = await drawn(page)
    check('tooManyIsNormalAtOnce', d.first && !d.afterOne429, d)
    await ctx.close()
  }
  {
    const { ctx, page } = await openTv(browser, { handoff: false, status: (n) => (n >= 2 ? 503 : 200) })
    await step(page, 500)
    const d = { first: await drawn(page) }
    await step(page, 10_000); d.afterOne503 = await drawn(page)
    await step(page, 10_000); d.afterTwo503 = await drawn(page)
    check('twoStrikes', d.first && d.afterOne503 && !d.afterTwo503, d)
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const page = await ctx.newPage()
    await routeAll(ctx, { board: FEED, presence: (route) => { const b = reply({ handoff: false }); b.sports.badminton.courts[1].snapshot = true; return json(route, 200, b) } })
    await page.goto(`${base}/badminton#k=${KEY}`); await page.waitForTimeout(3000)
    const d = { drawn: await drawn(page) }
    check('malformedIsNeverDrawn', !d.drawn, d)
    await ctx.close()
  }
  {
    const ctx = await browser.newContext()
    const page = await ctx.newPage()
    const seen = await routeAll(ctx, { board: FEED })
    for (const p of ['/reception', '/badminton', '/cricket']) { await page.goto(`${base}${p}`); await page.waitForTimeout(2500) }
    const d = { presenceRequests: seen.presence, frame: await page.evaluate(() => getComputedStyle(document.querySelector('[data-presence-frame]')).display) }
    check('publicAsksNothing', d.presenceRequests === 0 && d.frame === 'contents', d)
    await ctx.close()
  }
  {
    const port = new URL(base).port
    for (const host of ['www.extonsports.com', 'extonsports-v1.vercel.app']) {
      const b2 = await chromium.launch({ args: [`--host-resolver-rules=MAP ${host} 127.0.0.1`] })
      const ctx = await b2.newContext()
      const page = await ctx.newPage()
      const seen = await routeAll(ctx, { board: FEED, presence: (route) => json(route, 401, { error: 'This screen is not authorised.' }) })
      await page.goto(`http://${host}:${port}/badminton?presenceFixture=badminton-b2-b3#k=${KEY}`); await page.waitForTimeout(3000)
      const d = { host, drawn: await drawn(page), askedThePlatform: seen.presence > 0 }
      check(`fixtureIgnoredOn ${host}`, !d.drawn && d.askedThePlatform, d)
      await b2.close()
    }
  }
  {
    // The owner: his strip is clear of the screen's header; then his token expires and he is told.
    const { ctx, page } = await openTv(browser, { hash: `#v=${VTOK}`, as: 'viewer', status: (n) => (n >= 2 ? 401 : 200) })
    await step(page, 500)
    const geo = () => page.evaluate(() => {
      const strip = document.querySelector('[data-viewer-overlay], [data-viewer-expired]')
      const box = document.querySelector('[data-presence-frame] [style*="--vw"]')
      return { strip: strip?.dataset.viewerOverlay !== undefined ? 'overlay' : strip ? 'expired' : null, stripBottom: strip ? Math.round(strip.getBoundingClientRect().bottom) : null, boxTop: box ? Math.round(box.getBoundingClientRect().top) : null, text: strip?.innerText ?? null }
    })
    const a = await geo()
    a.drawn = await drawn(page)
    a.auth = (await page.evaluate(() => location.hash)) === '' ? 'wiped from the URL' : 'STILL IN THE URL'
    await page.screenshot({ path: join(out, 'viewer-strip.png') })
    await step(page, 10_000)
    const b = await geo()
    b.drawn = await drawn(page)
    b.token = await store(page, 'exton-viewer-key')
    await page.screenshot({ path: join(out, 'viewer-expired.png') })
    check('viewerStripClearOfTheHeader', a.strip === 'overlay' && a.drawn && a.stripBottom <= a.boxTop + 1 && a.auth === 'wiped from the URL', a)
    check('viewerExpiredIsSaid', b.strip === 'expired' && b.text === 'Live view expired: open it again from /admin/tvs' && !b.drawn && b.token === null && b.stripBottom <= b.boxTop + 1, b)
    await ctx.close()
  }
  report.functional = res
}

// ── embed ──────────────────────────────────────────────────────────────────────────────────
const SCENES = [
  { name: 'badminton', page: 'badminton', scenario: 'badmintonMockup', box: [B2, B3], tiles: 2 },
  { name: 'cricket (box fixture ids)', page: 'cricket', scenario: 'cricketOverstay', box: [BOX_FIX[1], BOX_FIX[2]], tiles: 2 },
  { name: 'cricket (real ids)', page: 'cricket', scenario: 'cricketOverstay', box: [C2, C3], tiles: 2 },
  { name: 'reception both', page: 'reception', scenario: 'receptionBoth', box: [B2, B3, BOX_FIX[1]], tiles: 3 },
]
const svg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#1d2b22"/><text x="200" y="160" fill="#cfe8d6" font-family="sans-serif" font-size="22" text-anchor="middle">${id.slice(0, 13)}</text></svg>`

async function embed(browser) {
  const harness = readFileSync(fileURLToPath(new URL('./embed-harness.html', import.meta.url)), 'utf8')
  const shell = shellPath ? readFileSync(shellPath, 'utf8') : null
  for (const sc of SCENES) {
    const s = UNBOOKED[sc.scenario]
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, timezoneId: 'America/New_York' })
    const page = await ctx.newPage()
    await routeAll(ctx, {
      board: unbookedBoard(s),
      box: (route) => {
        const u = new URL(route.request().url())
        if (u.pathname.startsWith('/tv/unbooked/')) {
          const html = shell
            ? shell.replace('/*CW_CONFIG*/null', JSON.stringify({ site: base, origins: [base], platform: 'https://app.orangish.io', embedQuery: `presenceFixture=${s.fixture}` }))
            : harness
          return route.fulfill({ contentType: 'text/html', body: html })
        }
        if (u.pathname === `/api/unbooked/${sc.page}`) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ v: 1, active: true, tiles: sc.box.map((id) => ({ court_id: id, label: id.slice(0, 8), url: `/unbooked/${id}/snap.jpg` })) }) })
        const snap = /^\/unbooked\/([0-9a-f-]{36})\/snap\.jpg$/.exec(u.pathname)
        if (snap) return route.fulfill({ contentType: 'image/svg+xml', body: svg(snap[1]) })
        return route.fulfill({ status: 204 })
      },
    })
    await ctx.clock.install({ time: instantOf(s) - 2000 })
    const url = shell
      ? `${BOX}/tv/unbooked/${sc.page}?k=${TAG}#k=${KEY}`
      : `${BOX}/tv/unbooked/${sc.page}?site=${encodeURIComponent(base)}&page=${sc.page}&fx=${s.fixture}&box=${sc.box.join(',')}#k=${KEY}`
    await page.goto(url, { waitUntil: 'load' })
    for (let i = 0; i < 4; i++) { await ctx.clock.runFor(1500); await page.waitForTimeout(900) }
    await freeze(page)
    const site = page.frames().find((f) => f.url().startsWith(base))
    const holes = site ? await site.evaluate(() => [...document.querySelectorAll('[data-esc-tile]')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.escTile, alias: e.dataset.escAlias ?? null, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } })) : []
    const drawnTiles = await page.evaluate((real) => [...document.querySelectorAll(real ? '#over .tile' : '.t')].map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } }), !!shell)
    const msgs = shell ? null : await page.evaluate(() => window.__msgs)
    const last = msgs ? [...msgs].reverse().find((m) => m.type === 'esc-tiles') : null
    const d = {
      shell: shell ? 'court-watch' : 'stand-in',
      holes: holes.length,
      tiles: drawnTiles.length,
      onTheShell: page.url().startsWith(BOX),
      ready: msgs ? msgs.some((m) => m.type === 'esc-ready' && m.v === 1 && m.page === sc.page) : null,
      reported: last ? last.tiles.length : null,
    }
    const near = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && Math.abs(a.w - b.w) <= 1 && Math.abs(a.h - b.h) <= 1
    d.tilesOnHoles = drawnTiles.every((t) => holes.some((h) => near(h, t)))
    d.holesReported = last ? holes.every((h) => last.tiles.some((t) => t.court_id === h.id && near(h, t)) && (!h.alias || last.tiles.some((t) => t.court_id === h.alias && near(h, t)))) : null
    const ok = d.onTheShell && d.holes === sc.tiles && d.tiles === sc.tiles && d.tilesOnHoles && d.ready !== false && d.holesReported !== false
    report[`embed/${d.shell}/${sc.name}`] = d
    line(ok, `embed ${d.shell} ${sc.name}`, JSON.stringify(d))
    await page.screenshot({ path: join(out, `embed-${d.shell}-${sc.name.replace(/[^a-z]+/g, '-')}.png`) })
    await ctx.close()
  }
}

mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
if (only.includes('fit')) await fit(browser)
if (only.includes('functional')) await functional(browser)
await browser.close()
if (only.includes('embed')) {
  /* The shell is at the box's private address (10.1.10.124) and, here, the site at loopback:
     Chrome's Local Network Access check refuses a private page framing a loopback one
     (net::ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS). On the TV the framed site is PUBLIC
     (www.extonsports.com), which the check never blocks, so it is switched off for this part
     only, to stand the box's origin up faithfully. */
  const lan = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks'] })
  await embed(lan)
  await lan.close()
}
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2))
console.log(`\n${failed ? `${failed} FAILED` : 'all passed'}: ${join(out, 'report.json')}`)
process.exitCode = failed ? 1 : 0
