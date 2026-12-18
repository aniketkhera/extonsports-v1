/* The link preview for extonsports.com/epl (/tcl until 2026-12-15), 2026-12-10
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   What WhatsApp, iMessage, Facebook and X show when someone shares the league's page is a
   card made for it, public/epl/epl-2027-share-24.jpg since 2026-12-18 (the EPL crest, "Tennis Cricket" over
   "Exton Premier League 2027" with the WINTER tile under it, the dates, the venue, the fee
   and the address).
   What is pinned, each of which `tsc` and the build would wave through when broken:
     • the card is there, and is a 1200x630 colour JPEG (read from its SOF header, no
       dependency); a JPEG has no transparency, so no app draws it over a white ground;
     • it stays under 300,000 bytes (WhatsApp is widely reported to skip larger preview
       images; the card is ~155 KB);
     • app/epl/page.tsx gives it, at 1200x630 with its alt, to BOTH the openGraph and the
       twitter block, and twitter keeps the large-image card;
     • both previews name the sport, which the league's name does not. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CARD = join(ROOT, "public/epl/epl-2027-share-24.jpg");

/** Width, height and component count from a JPEG's first SOF segment. */
function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, "JPEG SOI marker");
  for (let at = 2; at + 4 <= buf.length; ) {
    assert.equal(buf[at], 0xff, `marker at byte ${at}`);
    const marker = buf[at + 1];
    const length = buf.readUInt16BE(at + 2);
    // SOF0..SOF15, except DHT (C4), JPG (C8) and DAC (CC), which share the range.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7), components: buf[at + 9] };
    }
    at += 2 + length;
  }
  throw new Error("no SOF segment");
}

test("the share card is a 1200x630 colour JPEG under 300,000 bytes", () => {
  assert.equal(existsSync(CARD), true, "public/epl/epl-2027-share-24.jpg");
  const { width, height, components } = jpegSize(readFileSync(CARD));
  assert.equal(width, 1200, "width");
  assert.equal(height, 630, "height");
  assert.equal(components, 3, "three colour components (YCbCr), not greyscale or CMYK");
  assert.ok(statSync(CARD).size < 300_000, `${statSync(CARD).size} bytes`);
});

test("app/epl/page.tsx gives the card to both openGraph and twitter", () => {
  const page = readFileSync(join(ROOT, "app/epl/page.tsx"), "utf8");
  const image = page.match(/const SHARE_IMAGE = \{([\s\S]*?)\};/);
  assert.ok(image, "const SHARE_IMAGE = { ... };");
  assert.match(image[1], /url:\s*"\/epl\/epl-2027-share-24\.jpg"/);
  assert.match(image[1], /width:\s*1200\b/);
  assert.match(image[1], /height:\s*630\b/);
  assert.match(image[1], /alt:\s*"Exton Premier League 2027: tennis cricket at Exton Sports Center"/);

  // Each block runs from its key to the first line that closes it ("},").
  const block = (name) => {
    const m = page.match(new RegExp(`\\b${name}:\\s*\\{([\\s\\S]*?)\\n\\s*\\},`));
    assert.ok(m, `metadata.${name}`);
    return m[1];
  };
  const og = block("openGraph");
  const tw = block("twitter");
  assert.match(og, /images:\s*\[\s*SHARE_IMAGE\s*\]/);
  assert.match(tw, /images:\s*\[\s*SHARE_IMAGE\s*\]/);
  assert.match(tw, /card:\s*"summary_large_image"/);
  // The draw poster is no longer the preview, and no text there says EPTCL (the EPTCL_
  // constants are code: their values are the full name and the /epl path).
  for (const b of [og, tw]) {
    assert.doesNotMatch(b, /eptcl-2027-draw|EPTCL(?!_)/);
    assert.match(b, /title: `\$\{EPTCL_NAME\} · \$\{EPTCL_SPORT\}`/);
    assert.match(b, /description: SHARE_DESCRIPTION,/);
  }
  assert.match(page, /const SHARE_DESCRIPTION = `Tennis-ball cricket · /);
});
