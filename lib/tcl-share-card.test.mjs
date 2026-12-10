/* The link preview for extonsports.com/tcl, 2026-12-10
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   What WhatsApp, iMessage, Facebook and X show when someone shares the league's page is a
   card made for it, public/eptcl/tcl-2027-share.png (the TCL crest, "Tennis Cricket League
   2027", the dates, the venue, the fee and the address). It replaced the draw poster.
   What is pinned, each of which `tsc` and the build would wave through when broken:
     • the card is there, and is a 1200x630 PNG: 8-bit truecolor, no alpha and no tRNS, so
       no app draws it over a white or checked ground (read from the IHDR, no dependency);
     • it stays under 300 KB (WhatsApp is widely reported to skip larger preview images);
     • app/tcl/page.tsx gives it, at 1200x630 with its alt, to BOTH the openGraph and the
       twitter block, and twitter keeps the large-image card. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CARD = join(ROOT, "public/eptcl/tcl-2027-share.png");
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Every chunk type in a PNG, in order. */
function chunkTypes(buf) {
  const types = [];
  for (let at = 8; at + 8 <= buf.length; ) {
    const length = buf.readUInt32BE(at);
    types.push(buf.toString("latin1", at + 4, at + 8));
    at += 12 + length;
  }
  return types;
}

test("the share card is a 1200x630 truecolor PNG with no transparency, under 300 KB", () => {
  assert.equal(existsSync(CARD), true, "public/eptcl/tcl-2027-share.png");
  const buf = readFileSync(CARD);
  assert.deepEqual(buf.subarray(0, 8), PNG_SIGNATURE, "PNG signature");
  // The first chunk is always IHDR: length 13, then width, height, bit depth, colour type.
  assert.equal(buf.readUInt32BE(8), 13, "IHDR length");
  assert.equal(buf.toString("latin1", 12, 16), "IHDR");
  assert.equal(buf.readUInt32BE(16), 1200, "width");
  assert.equal(buf.readUInt32BE(20), 630, "height");
  assert.equal(buf[24], 8, "bit depth");
  assert.equal(buf[25], 2, "colour type 2 (RGB, no alpha)");
  const types = chunkTypes(buf);
  assert.equal(types.includes("tRNS"), false, "no tRNS chunk");
  assert.equal(types.at(-1), "IEND");
  assert.ok(statSync(CARD).size < 300 * 1024, `${statSync(CARD).size} bytes`);
});

test("app/tcl/page.tsx gives the card to both openGraph and twitter", () => {
  const page = readFileSync(join(ROOT, "app/tcl/page.tsx"), "utf8");
  const image = page.match(/^const SHARE_IMAGE = \{\n([\s\S]*?)\n\};$/m);
  assert.ok(image, "const SHARE_IMAGE = { ... };");
  assert.match(image[1], /^ {2}url: "\/eptcl\/tcl-2027-share\.png",$/m);
  assert.match(image[1], /^ {2}width: 1200,$/m);
  assert.match(image[1], /^ {2}height: 630,$/m);
  assert.match(image[1], /^ {2}alt: "Tennis Cricket League 2027 at Exton Sports Center",$/m);

  const block = (name) => {
    const m = page.match(new RegExp(`^ {2}${name}: \\{\\n([\\s\\S]*?)\\n {2}\\},$`, "m"));
    assert.ok(m, `metadata.${name}`);
    return m[1];
  };
  const og = block("openGraph");
  const tw = block("twitter");
  assert.match(og, /^ {4}images: \[SHARE_IMAGE\],$/m);
  assert.match(tw, /^ {4}images: \[SHARE_IMAGE\],$/m);
  assert.match(tw, /^ {4}card: "summary_large_image",$/m);
  // The draw poster is no longer the preview, and no text there says EPTCL (the EPTCL_
  // constants are code: their values are the full name and the /tcl path).
  for (const b of [og, tw]) {
    assert.doesNotMatch(b, /eptcl-2027-draw|EPTCL(?!_)/);
  }
});
