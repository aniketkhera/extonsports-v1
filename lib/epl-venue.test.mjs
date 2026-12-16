/* The venue photos on extonsports.com/epl (/tcl until 2026-12-15), 2026-12-11
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   app/epl/venue-photos.ts lists the eight photos of the cricket lanes; VenueGallery.tsx lays
   them out as a mosaic and opens each in a lightbox. What is pinned, none of which `tsc` or
   the build would notice when broken:
     • every photo's two JPEGs are in public/epl/venue/, at the width and height the list
       states (the page sets them on the <img>, so a wrong pair is layout shift), under the
       weight budget (large 250,000 bytes, tile 110,000), sRGB colour, with no EXIF or other
       metadata segment; the folder holds nothing else (it is served as it is);
     • the tile is the large photo scaled down, never a different shape;
     • both mosaics (2 columns on a phone, 4 from 768 px) are tiled exactly, every cell once,
       and each photo's cell suits it: a landscape fills 1x1 or 2x2, a portrait 1x2; the lead
       is the 2x2 at the top left on both;
     • every photo has its own alt text and caption;
     • the page mounts the gallery in #venue, links it from "On this page", and places it
       before the Flyer & video section;
     • every tile is lazy and async, and the lightbox is the native <dialog>. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { VENUE_PHOTOS, VENUE_GRID, gridLine } = await import("../app/epl/venue-photos.ts");
const PAGE = readFileSync(join(ROOT, "app/epl/page.tsx"), "utf8");
const GALLERY = readFileSync(join(ROOT, "app/epl/VenueGallery.tsx"), "utf8");

/** Width, height and component count from a JPEG's first SOF segment, and the APPn markers
 *  before it (APP0 JFIF is harmless; APP1 is EXIF/XMP, APP2 an ICC profile). */
function jpegInfo(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, "JPEG SOI marker");
  const app = [];
  for (let at = 2; at + 4 <= buf.length; ) {
    assert.equal(buf[at], 0xff, `marker at byte ${at}`);
    const marker = buf[at + 1];
    const length = buf.readUInt16BE(at + 2);
    if (marker >= 0xe0 && marker <= 0xef) app.push(marker - 0xe0);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7), components: buf[at + 9], app };
    }
    at += 2 + length;
  }
  throw new Error("no SOF segment");
}

const BUDGET = { lg: 250_000, sm: 110_000 };

test("each photo's JPEGs are in public/epl/venue/ at the stated size, under budget, no metadata", () => {
  assert.equal(VENUE_PHOTOS.length, 8);
  for (const p of VENUE_PHOTOS) {
    for (const v of ["lg", "sm"]) {
      const { src, w, h } = p[v];
      assert.match(src, new RegExp(`^/epl/venue/venue-[a-z-]+-${v}\\.jpg$`), src);
      const path = join(ROOT, "public", src);
      assert.ok(existsSync(path), `${src} is missing from public/`);
      const info = jpegInfo(readFileSync(path));
      assert.deepEqual([info.width, info.height, info.components], [w, h, 3], `${src}: size or colour`);
      assert.deepEqual(info.app.filter((n) => n !== 0), [], `${src} carries metadata (APP${info.app.join(", APP")})`);
      assert.ok(statSync(path).size < BUDGET[v], `${src} is ${statSync(path).size} bytes`);
    }
  }
});

test("public/epl/venue/ holds exactly the listed files", () => {
  const listed = VENUE_PHOTOS.flatMap((p) => [p.lg.src, p.sm.src].map((s) => s.replace("/epl/venue/", ""))).sort();
  assert.deepEqual(readdirSync(join(ROOT, "public/epl/venue")).sort(), listed);
  assert.equal(new Set(listed).size, listed.length);
});

test("each tile is its large photo scaled down", () => {
  for (const p of VENUE_PHOTOS) {
    assert.ok(p.sm.w < p.lg.w && p.sm.h < p.lg.h, p.id);
    assert.ok(Math.abs(p.sm.w / p.sm.h - p.lg.w / p.lg.h) < 0.01, `${p.id}: tile and large differ in shape`);
    assert.equal(Math.max(p.sm.w, p.sm.h), 800, p.id);
  }
});

for (const layout of ["phone", "wide"]) {
  test(`the ${layout} mosaic is tiled exactly, each photo in a cell that suits it`, () => {
    const { cols, rows } = VENUE_GRID[layout];
    const cells = Array.from({ length: rows }, () => Array(cols).fill(null));
    for (const p of VENUE_PHOTOS) {
      const [c, cs, r, rs] = p[layout];
      const landscape = p.lg.w > p.lg.h;
      const shape = `${cs}x${rs}`;
      assert.ok(landscape ? shape === "1x1" || shape === "2x2" : shape === "1x2", `${p.id}: ${landscape ? "landscape" : "portrait"} in ${shape}`);
      for (let y = r; y < r + rs; y++) {
        for (let x = c; x < c + cs; x++) {
          assert.ok(x >= 1 && x <= cols && y >= 1 && y <= rows, `${p.id} runs off the ${layout} grid`);
          assert.equal(cells[y - 1][x - 1], null, `${p.id} overlaps ${cells[y - 1][x - 1]} at column ${x}, row ${y}`);
          cells[y - 1][x - 1] = p.id;
        }
      }
    }
    assert.ok(cells.flat().every(Boolean), `${layout} mosaic has a hole`);
    assert.deepEqual(VENUE_PHOTOS[0][layout], [1, 2, 1, 2], "the lead is the 2x2 at the top left");
    assert.equal(VENUE_PHOTOS[0].id, "lanes-overview");
  });
}

test("gridLine writes a placement as CSS", () => {
  assert.equal(gridLine(1, 2), "1 / span 2");
  assert.equal(gridLine(3, 1), "3");
});

test("every photo has its own alt text and caption", () => {
  const alts = VENUE_PHOTOS.map((p) => p.alt);
  const captions = VENUE_PHOTOS.map((p) => p.caption);
  assert.equal(new Set(alts).size, alts.length);
  assert.equal(new Set(captions).size, captions.length);
  for (const p of VENUE_PHOTOS) {
    assert.ok(p.alt.length >= 60 && p.alt.length <= 260, `${p.id}: alt is ${p.alt.length} characters`);
    assert.doesNotMatch(p.alt, /^(image|photo|picture) of/i, p.id);
    assert.ok(p.caption.length >= 6 && p.caption.length <= 48, `${p.id}: caption`);
    // Every cell is at most as wide for its height as its photo, so cover trims the sides
    // only and a vertical focus would do nothing (venue-photos.ts, THE MOSAIC).
    assert.match(p.focus, /^\d{1,3}% 50%$/, `${p.id}: focus (horizontal choice only)`);
  }
});

test("the page mounts the gallery in #venue, before Flyer & video, and links it from On this page", () => {
  const section = PAGE.match(/<section id="venue"[\s\S]*?<\/section>/);
  assert.ok(section, "a section with id=\"venue\"");
  assert.match(section[0], /scroll-mt-24/);
  assert.match(section[0], /<VenueGallery \/>/);
  assert.match(PAGE, /\["#venue", "Venue"\],\s*\["#flyer", "Flyer & video"\]/);
  assert.ok(PAGE.indexOf('<section id="venue"') < PAGE.indexOf("<FlyerVideoSection />"));
});

test("every tile is lazy and async; the lightbox is the native <dialog>", () => {
  assert.match(GALLERY, /^"use client";/);
  assert.match(GALLERY, /loading="lazy"\s+decoding="async"/);
  assert.match(GALLERY, /<dialog\b/);
  assert.match(GALLERY, /\.showModal\(\)/);
  assert.match(GALLERY, /onClose=\{onClose\}/);
  assert.match(GALLERY, /e\.key === "ArrowRight"/);
  assert.match(GALLERY, /e\.key === "ArrowLeft"/);
});
