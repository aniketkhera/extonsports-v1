// Opens one TV's page as the club's set does: a 1280x720 page at 1.5 device pixels, with its board
// key in the fragment, its clock set to the made-up evening and running, and what it asks the
// platform answered by stub.mjs. Shared by record.mjs and check.mjs.
//
// Playwright is not this site's dependency: it is loaded from TV_FIT_FROM, a folder whose
// node_modules has it (by default the orangish-app checkout), as scripts/tv-fit does.
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { TVS, evening, platform } from './stub.mjs'

const require = createRequire(join(process.env.TV_FIT_FROM || join(homedir(), 'orangish-app'), 'package.json'))
const { chromium } = require('playwright')

/** A browser that can reach this computer and nothing else: no other name resolves, so a page
 *  cannot ask the real platform for anything, whatever it tries. The scale is the sets' own, and
 *  is given here as well as per page so that films come out at 1920x1080, not 1280x720. */
export const launch = () => chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--force-device-scale-factor=1.5'] })

/** @param {{ base: string, tv: keyof typeof TVS, start: number, keyed?: boolean, evening?: object }} o */
export async function openTv(browser, { base, tv, start, keyed = true, evening: e = evening() }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })
  const page = await ctx.newPage()
  const log = [] // every request to the platform: { path, keyed, at }
  const pictures = [] // every one of the closing screen's two pictures the browser asked for
  const errors = []
  const said = []
  let down = false
  let t0 = Date.now()
  const now = () => start + (Date.now() - t0)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => said.push(msg.text()))
  // Counted here, from before the page opens: the made-up clock below empties the page's own
  // performance.getEntriesByType('resource'), which then says 0 whatever was loaded.
  page.on('request', (r) => { if (r.url().includes('/closing/')) pictures.push(new URL(r.url()).pathname) })

  /* The answers, given inside the page in place of its fetch. Not Playwright's route(): that
     turns the browser's own cache off, and whether the pictures come from memory is one of the
     things to see. This site's own API is answered too: its server would ask the platform and
     YouTube. */
  await page.exposeFunction('demoAnswer', (url, authorization) => {
    const u = new URL(url, base)
    if (u.hostname === 'app.orangish.io') {
      log.push({ path: u.pathname, keyed: !!authorization, at: now() })
      return down ? null : platform(u.href, authorization, now(), e)
    }
    if (u.pathname === '/api/screen-version') return { status: 200, body: { version: 'local' } }
    if (u.pathname === '/api/live/status') return { status: 200, body: { live: false } }
    if (u.pathname === '/api/court-slots') {
      const { body } = platform('https://app.orangish.io/api/public/court-board', `Bearer ${TVS.reception.key}`, now(), e)
      return { status: 200, body: { ...body, extend: undefined } }
    }
    return { status: 404, body: {} }
  })
  await page.addInitScript(() => {
    const real = window.fetch
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input)
      if (!/app\.orangish\.io|\/api\//.test(url)) return real(input, init)
      const a = await window.demoAnswer(url, new Headers(init?.headers).get('authorization'))
      if (!a) throw new TypeError('Failed to fetch')
      return new Response(a.body ? JSON.stringify(a.body) : null, { status: a.status, headers: { 'content-type': 'application/json' } })
    }
  })
  await page.clock.install({ time: start })
  t0 = Date.now()
  await page.goto(`${base}${TVS[tv].path}${keyed ? `#k=${TVS[tv].key}` : ''}`, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  return { page, ctx, log, pictures, errors, said, now, evening: e, setDown: (v) => { down = v }, close: () => ctx.close() }
}

/** Holds the closing screen on page 1 or 2 (each 5 s into its turn), for a still. */
export async function holdPage(page, n) {
  await page.evaluate((t) => {
    for (const a of document.getAnimations()) {
      if (!/closing-/.test(a.animationName || '')) continue
      a.pause()
      a.currentTime = t
    }
  }, n === 1 ? 5_000 : 15_000)
}
