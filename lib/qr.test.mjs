/* The QR encoder for the gift card (lib/qr.ts), 2026-12-17.
   Run: npm test (node:test on the .ts source).

   The matrices below were made by the `qrcode` npm package (1.5.4; byte mode, level M, its own
   mask choice) on 2026-12-17 — an encoder written by other people — and hashed. lib/qr.ts was
   checked against that package module for module, all eight masks, on 99 texts from 1 to 660
   bytes (versions 1–20); these pins keep it from drifting. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const Q = await import("./qr.ts");

const rowsHash = (q) =>
  createHash("sha256")
    .update(q.modules.map((r) => r.map((v) => (v ? "1" : "0")).join("")).join("\n"))
    .digest("hex");

test("a short site link: version 3, mask 2 — the same modules as the qrcode package", () => {
  const q = Q.qrMatrix("https://www.extonsports.com/court-packs");
  assert.equal(q.version, 3);
  assert.equal(q.size, 29);
  assert.equal(q.mask, 2);
  assert.equal(rowsHash(q), "8a7323b4d298f14ccb15b46187dd5f461e65362d5efd9c92d420b17b5bf21648");
});

test("the booking form's pack link: version 6, mask 2 — the same modules as the qrcode package", () => {
  const q = Q.qrMatrix("https://app.orangish.io/book-court/exton-sports?pay=pack&sport_id=bfff160c-1e16-4932-9042-37380b3ec68a");
  assert.equal(q.version, 6);
  assert.equal(q.mask, 2);
  assert.equal(rowsHash(q), "39ae50341be534932083214b54f11e0022058518468a1991465c74c15422ef7b");
});

test("the three finder patterns, the timing rows and the dark module are where the standard puts them", () => {
  const q = Q.qrMatrix("https://www.extonsports.com/my-bookings");
  const m = q.modules;
  const s = q.size;
  for (const [x0, y0] of [[0, 0], [s - 7, 0], [0, s - 7]]) {
    for (let d = 0; d < 7; d++) {
      assert.equal(m[y0][x0 + d], true);
      assert.equal(m[y0 + 6][x0 + d], true);
      assert.equal(m[y0 + d][x0], true);
      assert.equal(m[y0 + d][x0 + 6], true);
    }
    assert.equal(m[y0 + 1][x0 + 1], false);
    assert.equal(m[y0 + 3][x0 + 3], true);
  }
  for (let i = 8; i < s - 8; i++) {
    assert.equal(m[6][i], i % 2 === 0);
    assert.equal(m[i][6], i % 2 === 0);
  }
  assert.equal(m[s - 8][8], true);
});

test("sizes: the smallest version that holds the text; too long for version 20 is null", () => {
  assert.equal(Q.qrMatrix("a").version, 1);
  assert.equal(Q.qrMatrix("x".repeat(14)).version, 1); // 14 bytes is version 1-M's limit
  assert.equal(Q.qrMatrix("x".repeat(15)).version, 2);
  assert.equal(Q.qrMatrix("x".repeat(663)).version, 20);
  assert.equal(Q.qrMatrix("x".repeat(667)), null);
});

test("the SVG path: one run per stretch of dark modules, offset by the quiet zone", () => {
  const q = { size: 3, version: 1, mask: 0, modules: [[true, true, false], [false, false, false], [true, false, true]] };
  assert.equal(Q.qrSvgPath(q, 4), "M4 4h2v1h-2zM4 6h1v1h-1zM6 6h1v1h-1z");
});
