/* The 24-team draws on extonsports.com/epl (app/eptcl/DrawsGallery.tsx), 2026-12-18.

   Every page and PDF the gallery shows or links must exist in public/, at its stated size, and
   none may be a 20-team file (public/epl/draws/, epl-2027-draw.*, epl-2027-draws.pdf), which
   stay only for links already shared. The /epl page must show the gallery. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GALLERY = readFileSync(join(ROOT, "app/eptcl/DrawsGallery.tsx"), "utf8");
const PAGE = readFileSync(join(ROOT, "app/epl/page.tsx"), "utf8");

/** WebP: RIFF....WEBP, then VP8 / VP8L / VP8X with the canvas size. */
function webpSize(buf) {
  assert.equal(buf.toString("ascii", 0, 4), "RIFF");
  assert.equal(buf.toString("ascii", 8, 12), "WEBP");
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (kind === "VP8L") { const b = buf.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
  if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  throw new Error(kind);
}

test("every draws page in the gallery exists at its stated size, and is a 24-team page", () => {
  const pages = [...GALLERY.matchAll(/\{ id: "([^"]+)", label: "([^"]+)", src: "([^"]+)", w: (\d+), h: (\d+)/g)];
  assert.deepEqual(pages.map((m) => m[2]), ["Overview", "Group A", "Group B", "Group C", "Group D", "Cup", "Plate", "Bowl", "Poster"]);
  for (const [, id, , src, w, h] of pages) {
    assert.match(src, /^\/epl\/(draws-24\/p[1-8]\.webp|epl-2027-draw-24\.webp)$/, id);
    const file = join(ROOT, "public", src);
    assert.ok(existsSync(file), src);
    assert.deepEqual(webpSize(readFileSync(file)), [Number(w), Number(h)], src);
  }
});

test("both PDFs are linked, exist, and say 8 pages; no 20-team file is linked", () => {
  for (const pdf of ["/epl/epl-2027-draws-24.pdf", "/epl/epl-2027-draw-24.pdf"]) {
    assert.ok(GALLERY.includes(`href="${pdf}"`), pdf);
    const buf = readFileSync(join(ROOT, "public", pdf));
    assert.equal(buf.toString("ascii", 0, 5), "%PDF-", pdf);
  }
  assert.match(GALLERY, /PDF, 8 pages, Letter/);
  assert.doesNotMatch(GALLERY, /"\/epl\/draws\/|epl-2027-draws?\.(pdf|webp)"/);
});

test("the /epl page shows the gallery in its draws section", () => {
  assert.match(PAGE, /^import DrawsGallery from "\.\.\/eptcl\/DrawsGallery";$/m);
  const section = PAGE.slice(PAGE.indexOf('<section id="draws"'), PAGE.indexOf("</section>", PAGE.indexOf('<section id="draws"')));
  assert.match(section, /<DrawsGallery \/>/);
  assert.match(section, /Four groups of six play a double round-robin/);
});
