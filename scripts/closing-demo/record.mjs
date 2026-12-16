// Films the closing screen on the real pages of this site, against stub.mjs (2026-12-15: Aniket
// sees it working before it goes on any TV). See README.md.
//
//   node scripts/closing-demo/record.mjs [--base http://localhost:3141] [--out <dir>] [--stills] [scene ...]
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { at, evening } from './stub.mjs'
import { holdPage, launch, openTv } from './tv.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1] }
const flag = (k) => { const i = args.indexOf(k); return i >= 0 && !!args.splice(i, 1) }
const base = opt('--base', 'http://localhost:3141').replace(/\/$/, '')
const out = opt('--out', join(tmpdir(), 'closing-demo'))
const stillsOnly = flag('--stills')

/** name: [tv, from, to]. Each page is opened 12 s before its film starts, and then simply runs. */
const FILMS = {
  'reception-9.54-to-9.56': ['reception', at(21, 54), at(21, 56)],
  'reception-10.00': ['reception', at(21, 59, 45), at(22, 0, 25)],
  'cricket-around-10.00': ['cricket', at(21, 59, 30), at(22, 0, 45)],
  'badminton-around-10.00': ['badminton', at(21, 59, 45), at(22, 0, 25)],
  'vestibule-9.55': ['vestibule', at(21, 54, 45), at(21, 55, 25)],
  'exit-door-9.55': ['outside', at(21, 54, 45), at(21, 55, 25)],
}
/** name: [tv, the moment, page 1 or 2 (0: whatever is up), changes to the evening]. */
const STILLS = {
  'reception-before-1': ['reception', at(21, 55, 6), 1],
  'reception-before-2': ['reception', at(21, 55, 16), 2],
  'reception-after-1': ['reception', at(22, 1, 6), 1],
  'reception-after-2': ['reception', at(22, 1, 16), 2],
  'cricket-before-the-end': ['cricket', at(21, 58), 0],
  'cricket-after-1': ['cricket', at(22, 1, 6), 1],
  'vestibule-before-1': ['vestibule', at(21, 55, 6), 1],
  'vestibule-before-2': ['vestibule', at(21, 55, 16), 2],
  'exit-door-after-1': ['outside', at(22, 1, 6), 1],
  'exit-door-after-2': ['outside', at(22, 1, 16), 2],
  // Reception, kept from the digits: it sends people to the other two TVs.
  'reception-no-digits-1': ['reception', at(22, 1, 6), 1, { refused: ['reception'] }],
  'reception-no-digits-2': ['reception', at(22, 1, 16), 2, { refused: ['reception'] }],
  'no-code-tonight-1': ['reception', at(21, 56), 1, { digits: null }],
  'no-code-tonight-2': ['reception', at(21, 56), 2, { digits: null }],
  'no-automatic-lights-1': ['reception', at(22, 1, 6), 1, { lights: false }],
  // The widest there can be: seven zeros, half past midnight.
  'widest-before-1': ['reception', at(24, 26), 1, { endsAt: at(24, 30), digits: '0000000' }],
  'widest-before-2': ['reception', at(24, 26), 2, { endsAt: at(24, 30), digits: '0000000' }],
  'widest-after-1': ['reception', at(24, 31), 1, { endsAt: at(24, 30), digits: '0000000' }],
}

const wanted = (name) => !args.length || args.some((a) => name.startsWith(a))
const browser = await launch()
mkdirSync(out, { recursive: true })

for (const [name, [tv, when, n, change]] of Object.entries(STILLS)) {
  if (!wanted(name)) continue
  const t = await openTv(browser, { base, tv, start: when - 3_000, evening: { ...evening(), ...change } })
  if (n) await t.page.locator('[data-closing]').waitFor({ timeout: 10_000 })
  await t.page.waitForTimeout(Math.max(0, when - t.now()))
  if (n) await holdPage(t.page, n)
  await t.page.screenshot({ path: join(out, `${name}.png`) })
  console.log(`still ${name}${t.errors.length ? `  ERRORS ${t.errors.join(' | ')}` : ''}`)
  await t.close()
}

/* The browser hands over a picture each time the screen changes. Each is kept for as long as it
   was up, so the film runs in real time. */
async function film(page, ms, file) {
  const dir = join(out, `.${Date.now()}`)
  mkdirSync(dir)
  const cdp = await page.context().newCDPSession(page)
  const shots = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const f = join(dir, `${String(shots.length).padStart(5, '0')}.jpg`)
    writeFileSync(f, Buffer.from(data, 'base64'))
    shots.push({ f, t: metadata.timestamp })
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 2 })
  await page.waitForTimeout(ms)
  await cdp.send('Page.stopScreencast')
  await cdp.detach() // a picture still on its way would be written to a folder that is gone
  const end = shots[0].t + ms / 1000
  const list = shots.map((s, i) => `file '${s.f}'\nduration ${Math.max(0.001, (shots[i + 1]?.t ?? end) - s.t).toFixed(4)}`)
  writeFileSync(join(dir, 'list.txt'), [...list, `file '${shots.at(-1).f}'`].join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'),
    '-vf', 'scale=1920:1080:flags=lanczos,fps=25', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file])
  rmSync(dir, { recursive: true })
  return shots.length
}

for (const [name, [tv, from, to]] of Object.entries(stillsOnly ? {} : FILMS)) {
  if (!wanted(name)) continue
  const t = await openTv(browser, { base, tv, start: from - 12_000 })
  await t.page.waitForTimeout(Math.max(0, from - t.now()))
  const pictures = await film(t.page, to - from, join(out, `${name}.mp4`))
  console.log(`film  ${name}  ${(to - from) / 1000} s, ${pictures} pictures${t.errors.length ? `  ERRORS ${t.errors.join(' | ')}` : ''}`)
  await t.close()
}
await browser.close()
console.log(out)
