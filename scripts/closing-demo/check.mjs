// Does the closing screen keep its rules in a real browser? (2026-12-15) The pure half is held by
// app/components/closing-pure.test.mjs; this is the rest, on the pages themselves: who asks, what is
// covered, what is left behind. Takes about nine minutes.
//
//   node scripts/closing-demo/check.mjs [--base http://localhost:3141]
import { at, evening } from './stub.mjs'
import { launch, openTv } from './tv.mjs'

const i = process.argv.indexOf('--base')
const base = (i < 0 ? 'http://localhost:3141' : process.argv[i + 1]).replace(/\/$/, '')
const browser = await launch()
let failed = 0
const ok = (what, yes, more = '') => { if (!yes) failed++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}${yes ? '' : `  ${more}`}`) }

const CODE = evening().digits
const closing = (t) => t.page.evaluate(() => document.querySelector('[data-closing]')?.dataset.closing ?? null)
/** The text of the closing screen; its digits are drawn as two groups. */
const text = (t) => t.page.evaluate(() => document.querySelector('[data-closing]')?.innerText.replace(/\s+/g, ' ') ?? '')
const hasDigits = async (t) => (await t.page.evaluate(() => document.documentElement.outerHTML)).includes(CODE.slice(3))
const until = async (t, when) => t.page.waitForTimeout(Math.max(0, when - t.now()))
const tv = (o) => openTv(browser, { base, ...o })
const gone = (t, ms) => t.page.locator('[data-closing]').waitFor({ state: 'detached', timeout: ms }).then(() => true, () => false)
const up = (t, ms) => t.page.locator('[data-closing]').waitFor({ timeout: ms }).then(() => true, () => false)

/** Every word of both pages is 20 CSS px or more, inside its own column, and on top of no other.
 *  (3 px at the sides: the headline and the strip's digits hang 2.7 and 1.9 px over the edge on
 *  purpose, so that their letters, not their boxes, line up with what is around them.) */
async function fits(what, t) {
  const bad = await t.page.evaluate(() => {
    const out = []
    for (const page of document.querySelectorAll('[data-closing] section')) {
      const words = []
      const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
      for (let n; (n = walk.nextNode());) {
        if (!n.textContent.trim()) continue
        const r = document.createRange()
        r.selectNodeContents(n)
        const column = [...page.children].find((c) => c.contains(n)).getBoundingClientRect()
        const size = parseFloat(getComputedStyle(n.parentElement).fontSize)
        for (const b of r.getClientRects()) {
          // The letters themselves: a line's box is taller than the capitals drawn in it.
          const w = { text: n.textContent, l: b.left, r: b.right, t: (b.top + b.bottom) / 2 - size * 0.42, b: (b.top + b.bottom) / 2 + size * 0.42 }
          if (size < 20) out.push(`small: ${w.text}`)
          if (w.l < column.left - 3 || w.r > column.right + 3 || w.t < column.top - 1 || w.b > column.bottom + 1) out.push(`outside: ${w.text}`)
          for (const o of words) if (w.l < o.r - 1 && o.l < w.r - 1 && w.t < o.b - 1 && o.t < w.b - 1) out.push(`over each other: ${o.text} / ${w.text}`)
          words.push(w)
        }
      }
    }
    return out
  })
  ok(`${what}: every word fits`, !bad.length, bad.join(' | '))
}

// ── Nobody but a paired TV ──────────────────────────────────────────────────
for (const id of ['reception', 'vestibule', 'outside', 'badminton', 'cricket']) {
  const t = await tv({ tv: id, start: at(22, 1), keyed: false })
  await t.page.waitForTimeout(3_000)
  ok(`/${id} without a key: no request, no picture, no closing screen`, !t.log.length && !t.pictures.length && !(await closing(t)), JSON.stringify([t.log, t.pictures]))
  await t.close()
}
{
  // The same count where the answer is two, so that the five above could have said otherwise.
  const t = await tv({ tv: 'reception', start: at(20) })
  await t.page.waitForTimeout(3_000)
  ok('/reception with its key: both pictures, hours before they are needed', [...new Set(t.pictures)].length === 2 && !(await closing(t)), JSON.stringify(t.pictures))
  await t.close()
}

// ── Armed, then up at `from`, with the digits from the first moment ─────────
{
  const t = await tv({ tv: 'reception', start: at(21, 54, 50) })
  const seen = []
  await t.page.exposeFunction('seen', (w) => seen.push([t.now(), w]))
  await t.page.evaluate(() => new MutationObserver(() => {
    const el = document.querySelector('[data-closing]')
    window.seen(el ? el.innerText.replace(/\s+/g, ' ') : '')
  }).observe(document.body, { childList: true, subtree: true }))
  await until(t, at(21, 54, 59))
  ok('reception, armed: nothing drawn before `from`', !(await closing(t)) && !(await hasDigits(t)))
  ok('reception: up at `from`', await up(t, 4_000))
  const first = seen.find(([, w]) => w)
  ok('reception: up within half a second of 9:55:00', first && first[0] - at(21, 55) < 500, JSON.stringify(first))
  ok('reception: never says the code is on another screen first', first && first[1].includes('123 4567') && !/RECEPTION TV/i.test(first[1]), JSON.stringify(first))
  const bands = await t.page.evaluate(() => {
    const r = (el) => el.getBoundingClientRect()
    const cover = document.querySelector('[data-closing] > div > div:last-child')
    const clock = [...document.querySelectorAll('span')].find((x) => /\d:\d\d:\d\d/.test(x.textContent) && !x.closest('[data-closing]'))
    const qr = document.querySelector('img[src="/reception/book-qr.svg"]')
    return { top: r(cover).top >= r(clock).bottom, foot: r(cover).bottom <= r(qr).top, qr: qr.checkVisibility() }
  })
  ok('reception: the header and the band are clear of it', bands.top && bands.foot && bands.qr, JSON.stringify(bands))
  const small = await t.page.evaluate(() => [...document.querySelectorAll('[data-closing] *')]
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !el.closest('[aria-hidden="true"][style*="hidden"]'))
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 20).map((el) => el.textContent))
  ok('every word is 20 CSS px or more on the 1280-wide sets', !small.length, small.join(' | '))
  const cut = await t.page.evaluate(() => {
    const inside = document.querySelector('[data-closing] > div > div:last-child').getBoundingClientRect()
    return [...document.querySelectorAll('[data-closing] p, [data-closing] h1, [data-closing] h2, [data-closing] span')]
      .filter((el) => { const e = el.getBoundingClientRect(); return e.width && !el.closest('[aria-hidden="true"][style*="hidden"]') && (e.right > inside.right + 1 || e.bottom > inside.bottom + 1 || el.scrollWidth > el.clientWidth + 2 && el.clientWidth) })
      .map((el) => el.textContent)
  })
  ok('nothing runs out of the page', !cut.length, cut.join(' | '))
  await fits('reception', t)

  // Where the digits must never be.
  const kept = await t.page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + location.href + document.cookie)
  ok('the digits are in no storage, cookie or address', !kept.includes(CODE) && !kept.includes(CODE.slice(3)))
  ok('the digits are in no console line', !t.said.some((x) => x.includes(CODE.slice(3))))
  ok('the beat and every other request carry none', !t.log.some((r) => r.path.includes(CODE)))

  // A reload in the middle of the window, as a deploy does.
  await t.page.reload()
  ok('a reload in the window: it comes back by itself', await up(t, 4_000) && (await text(t)).includes('123 4567'))

  // The last booking is extended to 10:30: down on the next poll, and only then back.
  t.evening.endsAt = at(22, 30)
  ok('extended: it comes down on the next poll', await gone(t, 17_000) && !(await hasDigits(t)))
  t.evening.endsAt = at(22)
  ok('and back', await up(t, 62_000))
  // The platform goes away: up for 90 s at the most, digits and all.
  t.setDown(true)
  const lost = t.now()
  ok('no answer for 90 s: it comes down', await gone(t, 92_000) && t.now() - lost > 70_000 && !(await hasDigits(t)), `${t.now() - lost} ms`)
  t.setDown(false)
  ok('and returns with the platform', await up(t, 17_000))
  ok('no page error', !t.errors.length, t.errors.join(' | '))
  await t.close()
}

// ── The court TVs: the extend codes until the end, then this. (The codes are still on the board
//    for 10 minutes more, under it: README.md.) ──────────────────────────────
{
  const t = await tv({ tv: 'cricket', start: at(21, 59, 28) }) // the board takes up its offers on the quarter minute
  await until(t, at(21, 59, 57))
  const panel = () => t.page.evaluate(() => !!document.querySelector('[data-extend-panel]'))
  ok('cricket: the extend codes are up to the end', await panel() && !(await closing(t)))
  ok('cricket: the closing screen at 10:00', await up(t, 5_000) && (await closing(t)) === 'after' && (await text(t)).includes('123 4567'))
  ok('cricket: the board is still there underneath', await panel())
  await t.close()
}

// ── The unbooked-court layout gives way: nothing for the box's live tiles to sit in ─
for (const [id, start] of [['badminton', at(21, 59, 48)], ['reception', at(21, 54, 48)]]) {
  const t = await tv({ tv: id, start, evening: { ...evening(), unbooked: true } })
  const layouts = () => t.page.locator('[data-unbooked-layout]').count()
  await t.page.locator('[data-unbooked-layout]').first().waitFor({ timeout: 8_000 }).catch(() => {})
  const before = await layouts()
  ok(`${id}: the live layout, then none of it under the closing screen`, before > 0 && await up(t, 15_000) && (await layouts()) === 0, `${before} before, ${await layouts()} under`)
  t.evening.closing = false
  ok(`${id}: and back once it is down`, await gone(t, 17_000) && (await layouts()) > 0)
  await t.close()
}

// ── The TVs without digits, and their slides ────────────────────────────────
for (const id of ['vestibule', 'outside']) {
  const t = await tv({ tv: id, start: at(21, 54, 55) })
  ok(`${id}: up`, await up(t, 9_000))
  const says = await text(t)
  ok(`${id}: says where the code is, and shows none`, /ON THE RECEPTION TV/i.test(says) && !(await hasDigits(t)) && !/photo of the code/i.test(says), says)
  // 30 s: a whole round of its slides.
  let slides = 0
  for (let n = 0; n < 30; n++) {
    slides += await t.page.evaluate(() => [...document.querySelectorAll('img[src*="pb-logo"], img[src*="epl-logo"]')].filter((x) => x.checkVisibility({ visibilityProperty: true })).length)
    await t.page.waitForTimeout(1_000)
  }
  ok(`${id}: no promo slide while it is up`, slides === 0, `${slides} sightings`)
  await fits(`${id}, before the end`, t)
  t.evening.closing = false
  ok(`${id}: cancelled, it comes down`, await gone(t, 17_000))
  await t.close()
}

// ── Where the words send people: never to a TV that may not have the code, nor to themselves ─
for (const [id, change, before, after] of [
  ['vestibule', {}, 'ON THE RECEPTION TV', 'ON THE RECEPTION, BADMINTON AND CRICKET TVS'],
  // Reception's key was made again: its closing screen starts switched off.
  ['outside', { off: ['reception'] }, 'IN YOUR BOOKING EMAIL', 'ON THE RECEPTION, BADMINTON AND CRICKET TVS'],
  // The platform could not record that this TV was shown the code, so it gets none.
  ['reception', { refused: ['reception'] }, 'IN YOUR BOOKING EMAIL', 'ON THE BADMINTON AND CRICKET TVS'],
  ['badminton', { refused: ['badminton'] }, null, 'ON THE RECEPTION AND CRICKET TVS'],
]) {
  const t = await tv({ tv: id, start: at(21, 59, 48), evening: { ...evening(), ...change } })
  // Both pages say it, and page 1 over several lines.
  const twice = (says, words) => says.toUpperCase().split(words).length === 3
  if (before) {
    await up(t, 9_000)
    ok(`${id} ${JSON.stringify(change)}, before the end: ${before}`, twice(await text(t), before), await text(t))
  }
  await until(t, at(22, 0, 16)) // a whole poll after the end
  const says = await text(t)
  ok(`${id} ${JSON.stringify(change)}, after the end: ${after}`, twice(says, after) && !/RECEPTION TV\b/i.test(says) && !(await hasDigits(t)), says)
  await fits(`${id} ${JSON.stringify(change)}, after the end`, t)
  await t.close()
}

// ── No code tonight ─────────────────────────────────────────────────────────
{
  const t = await tv({ tv: 'reception', start: at(21, 54, 55), evening: { ...evening(), digits: null } })
  ok('no code: up', await up(t, 9_000))
  const says = await text(t)
  ok('no code: the email, and the number for those without one, on both pages', says.split('No email? Call (484) 252-2523').length === 3 && !(await hasDigits(t)), says)
  await fits('no code', t)
  await t.close()
}

// ── The pictures are loaded with the page, and drawn with the line down ─────
{
  const t = await tv({ tv: 'reception', start: at(21, 54, 45) })
  await t.page.waitForTimeout(2_000)
  let asked = 0
  t.page.on('request', (r) => { if (r.url().includes('/closing/')) asked++ })
  await t.ctx.setOffline(true)
  await up(t, 20_000)
  await t.page.waitForTimeout(500)
  const drawn = await t.page.evaluate(() => [...document.querySelectorAll('[data-closing] img')].filter((x) => x.src.includes('/closing/')).map((x) => x.naturalWidth))
  ok('the pictures are drawn with the line down, without being asked for again', asked === 0 && drawn.length === 2 && drawn.every((w) => w > 0), `${asked} ${drawn}`)
  // Two pages, ten seconds each.
  const shown = () => t.page.evaluate(() => [...document.querySelectorAll('[data-closing] section')].map((x) => Number(getComputedStyle(x).opacity)))
  const turns = []
  for (const s of [5, 15, 25, 35]) {
    await until(t, at(21, 55, s))
    turns.push((await shown()).map((o) => Math.round(o)).join(''))
  }
  ok('the pages take turns, 10 s each', turns.join(' ') === '10 01 10 01', turns.join(' '))
  await t.close()
}

await browser.close()
console.log(failed ? `${failed} FAILED` : 'all good')
process.exitCode = failed ? 1 : 0
