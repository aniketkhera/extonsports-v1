// A QR code for a URL, 2026-12-17 — for the printable gift card (app/court-packs/gift-card).
// Pure, no dependency, server or browser.
//
// WHY HERE AND NOT A PACKAGE: the site had no QR dependency (the vestibule TV's QR is a static
// SVG made once, offline — public/vestibule/packs-qr.svg), and a gift card's "how to start"
// link comes from the platform per card, so it has to be drawn at request time. A full QR
// library would be most of its size in modes and levels this never uses. This is the
// standard algorithm (ISO/IEC 18004), cut down to what a link needs:
//   • byte mode only (a URL is bytes, UTF-8);
//   • error correction level M only (about 15% of the code can be damaged and still scan — a
//     card that has been in a pocket);
//   • versions 1–20 (up to 666 bytes; a start link is under 200);
//   • the mask chosen by the standard's four penalty rules, as most encoders do.
// Its output was checked module for module against the `qrcode` npm package (1.5.4, byte
// mode, level M) on 2026-12-17; lib/qr.test.mjs pins a matrix so a change cannot drift.

/** Error-correction codewords per block, level M, indexed by version (index 0 unused). */
const ECC_PER_BLOCK_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26]
/** Number of error-correction blocks, level M, indexed by version. */
const BLOCKS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16]
export const QR_MAX_VERSION = 20
/** Level M's two format-information bits. */
const ECL_M_BITS = 0

/** A square of modules, true = dark. `size` = 17 + 4 × version. */
export type QrMatrix = { size: number; version: number; mask: number; modules: boolean[][] }

/** Modules left for data and error correction once the function patterns are drawn. */
function rawDataModules(ver: number): number {
  let r = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const align = Math.floor(ver / 7) + 2
    r -= (25 * align - 10) * align - 55
    if (ver >= 7) r -= 36
  }
  return r
}

function dataCodewords(ver: number): number {
  return Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK_M[ver] * BLOCKS_M[ver]
}

/** Multiply in GF(2^8) modulo x^8 + x^4 + x^3 + x^2 + 1. */
function gfMul(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}

function rsDivisor(degree: number): number[] {
  const r: number[] = new Array(degree).fill(0)
  r[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = gfMul(r[j], root)
      if (j + 1 < r.length) r[j] ^= r[j + 1]
    }
    root = gfMul(root, 0x02)
  }
  return r
}

function rsRemainder(data: number[], divisor: number[]): number[] {
  const r: number[] = new Array(divisor.length).fill(0)
  for (const b of data) {
    const factor = b ^ (r.shift() as number)
    r.push(0)
    divisor.forEach((d, i) => {
      r[i] ^= gfMul(d, factor)
    })
  }
  return r
}

/** The data codewords for `bytes` in byte mode, terminated and padded to the version's size. */
function encodeData(bytes: Uint8Array, ver: number): number[] {
  const bits: number[] = []
  const put = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }
  put(0b0100, 4)
  put(bytes.length, ver <= 9 ? 8 : 16)
  for (const b of bytes) put(b, 8)
  const capacity = dataCodewords(ver) * 8
  put(0, Math.min(4, capacity - bits.length))
  put(0, (8 - (bits.length % 8)) % 8)
  const out: number[] = []
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0))
  for (let pad = 0xec; out.length < dataCodewords(ver); pad ^= 0xec ^ 0x11) out.push(pad)
  return out
}

/** Split into blocks, add each block's error correction, and interleave. */
function withEcc(data: number[], ver: number): number[] {
  const numBlocks = BLOCKS_M[ver]
  const eccLen = ECC_PER_BLOCK_M[ver]
  const raw = Math.floor(rawDataModules(ver) / 8)
  const numShort = numBlocks - (raw % numBlocks)
  const shortLen = Math.floor(raw / numBlocks)
  const divisor = rsDivisor(eccLen)
  const blocks: number[][] = []
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1))
    k += dat.length
    const ecc = rsRemainder(dat, divisor)
    if (i < numShort) dat.push(0)
    blocks.push(dat.concat(ecc))
  }
  const out: number[] = []
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((b, j) => {
      if (i !== shortLen - eccLen || j >= numShort) out.push(b[i])
    })
  }
  return out
}

function alignmentPositions(ver: number, size: number): number[] {
  if (ver === 1) return []
  const n = Math.floor(ver / 7) + 2
  const step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2
  const r = [6]
  for (let pos = size - 7; r.length < n; pos -= step) r.splice(1, 0, pos)
  return r
}

const getBit = (x: number, i: number) => ((x >>> i) & 1) !== 0

// Plain fields, no parameter properties: node:test loads this file with type stripping only.
class Grid {
  readonly ver: number
  readonly size: number
  readonly m: boolean[][]
  readonly fn: boolean[][]
  constructor(ver: number) {
    this.ver = ver
    this.size = ver * 4 + 17
    this.m = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false))
    this.fn = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false))
  }
  /** x = column, y = row. */
  setFn(x: number, y: number, dark: boolean) {
    this.m[y][x] = dark
    this.fn[y][x] = true
  }
  drawFunctionPatterns() {
    const s = this.size
    for (let i = 0; i < s; i++) {
      this.setFn(6, i, i % 2 === 0)
      this.setFn(i, 6, i % 2 === 0)
    }
    for (const [cx, cy] of [[3, 3], [s - 4, 3], [3, s - 4]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy))
          const x = cx + dx
          const y = cy + dy
          if (x >= 0 && x < s && y >= 0 && y < s) this.setFn(x, y, d !== 2 && d !== 4)
        }
      }
    }
    const pos = alignmentPositions(this.ver, s)
    pos.forEach((px, i) => {
      pos.forEach((py, j) => {
        const corner = (i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)
        if (corner) return
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) this.setFn(px + dx, py + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
        }
      })
    })
    this.drawFormat(0)
    if (this.ver >= 7) {
      let rem = this.ver
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
      const bits = (this.ver << 12) | rem
      for (let i = 0; i < 18; i++) {
        const b = getBit(bits, i)
        const a = s - 11 + (i % 3)
        const c = Math.floor(i / 3)
        this.setFn(a, c, b)
        this.setFn(c, a, b)
      }
    }
  }
  drawFormat(mask: number) {
    const s = this.size
    const data = (ECL_M_BITS << 3) | mask
    let rem = data
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const bits = ((data << 10) | rem) ^ 0x5412
    for (let i = 0; i <= 5; i++) this.setFn(8, i, getBit(bits, i))
    this.setFn(8, 7, getBit(bits, 6))
    this.setFn(8, 8, getBit(bits, 7))
    this.setFn(7, 8, getBit(bits, 8))
    for (let i = 9; i < 15; i++) this.setFn(14 - i, 8, getBit(bits, i))
    for (let i = 0; i < 8; i++) this.setFn(s - 1 - i, 8, getBit(bits, i))
    for (let i = 8; i < 15; i++) this.setFn(8, s - 15 + i, getBit(bits, i))
    this.setFn(8, s - 8, true)
  }
  drawCodewords(data: number[]) {
    const s = this.size
    let i = 0
    for (let right = s - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5
      for (let vert = 0; vert < s; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j
          const upward = ((right + 1) & 2) === 0
          const y = upward ? s - 1 - vert : vert
          if (!this.fn[y][x] && i < data.length * 8) {
            this.m[y][x] = getBit(data[i >>> 3], 7 - (i & 7))
            i++
          }
        }
      }
    }
  }
  applyMask(mask: number) {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (this.fn[y][x]) continue
        let flip: boolean
        switch (mask) {
          case 0: flip = (x + y) % 2 === 0; break
          case 1: flip = y % 2 === 0; break
          case 2: flip = x % 3 === 0; break
          case 3: flip = (x + y) % 3 === 0; break
          case 4: flip = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break
          case 5: flip = ((x * y) % 2) + ((x * y) % 3) === 0; break
          case 6: flip = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break
          default: flip = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
        }
        if (flip) this.m[y][x] = !this.m[y][x]
      }
    }
  }
}

/**
 * The standard's penalty for a finished symbol (lower is better). Rule 1: runs of five or more
 * modules of one colour, in rows and columns; rule 2: 2 × 2 blocks of one colour; rule 3: the
 * finder-like 1:1:3:1:1 pattern with four light modules on one side; rule 4: the dark share's
 * distance from 50%.
 */
export function penalty(m: boolean[][]): number {
  const s = m.length
  let p = 0
  for (let row = 0; row < s; row++) {
    for (const vertical of [false, true]) {
      let run = 0
      let last: boolean | null = null
      let window = 0
      for (let col = 0; col < s; col++) {
        const v = vertical ? m[col][row] : m[row][col]
        if (v === last) {
          run++
        } else {
          if (run >= 5) p += 3 + (run - 5)
          last = v
          run = 1
        }
        window = ((window << 1) & 0x7ff) | (v ? 1 : 0)
        if (col >= 10 && (window === 0x5d0 || window === 0x05d)) p += 40
      }
      if (run >= 5) p += 3 + (run - 5)
    }
  }
  for (let y = 0; y < s - 1; y++) {
    for (let x = 0; x < s - 1; x++) {
      const v = m[y][x]
      if (v === m[y][x + 1] && v === m[y + 1][x] && v === m[y + 1][x + 1]) p += 3
    }
  }
  let dark = 0
  for (const r of m) for (const v of r) if (v) dark++
  p += Math.abs(Math.ceil((dark * 100) / (s * s) / 5) - 10) * 10
  return p
}

/**
 * The QR code for `text` (UTF-8, byte mode, level M), in the smallest version that holds it,
 * with the best mask by penalty — or with `opts.mask` / at least `opts.minVersion` when asked
 * (tests). null when the text is too long for version 20.
 */
export function qrMatrix(text: string, opts: { mask?: number; minVersion?: number } = {}): QrMatrix | null {
  const bytes = new TextEncoder().encode(text)
  let ver = Math.max(1, Math.min(QR_MAX_VERSION, opts.minVersion ?? 1))
  for (; ver <= QR_MAX_VERSION; ver++) {
    const header = 4 + (ver <= 9 ? 8 : 16)
    if (header + bytes.length * 8 <= dataCodewords(ver) * 8) break
  }
  if (ver > QR_MAX_VERSION) return null
  const codewords = withEcc(encodeData(bytes, ver), ver)
  const masks = opts.mask !== undefined ? [opts.mask] : [0, 1, 2, 3, 4, 5, 6, 7]
  let best: QrMatrix | null = null
  let bestScore = Infinity
  for (const mask of masks) {
    const g = new Grid(ver)
    g.drawFunctionPatterns()
    g.drawCodewords(codewords)
    g.applyMask(mask)
    g.drawFormat(mask)
    const score = masks.length === 1 ? 0 : penalty(g.m)
    if (score < bestScore) {
      bestScore = score
      best = { size: g.size, version: ver, mask, modules: g.m }
    }
  }
  return best
}

/**
 * The dark modules as one SVG path, with a `quiet`-module border, in module units: draw it in
 * an <svg viewBox="0 0 {size + 2 × quiet} {same}"> with shape-rendering="crispEdges". One path
 * rather than hundreds of rects, so the HTML stays small.
 */
export function qrSvgPath(q: QrMatrix, quiet = 4): string {
  const parts: string[] = []
  for (let y = 0; y < q.size; y++) {
    for (let x = 0; x < q.size; ) {
      if (!q.modules[y][x]) {
        x++
        continue
      }
      let w = 1
      while (x + w < q.size && q.modules[y][x + w]) w++
      parts.push(`M${x + quiet} ${y + quiet}h${w}v1h-${w}z`)
      x += w
    }
  }
  return parts.join('')
}
