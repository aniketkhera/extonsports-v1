/* The open field video, 2026-12-19 (lib/field-video.ts). Run: npm test
   Pinned: the files are where the pages say, at the size they print; the poster is a 1280x720 JPEG
   small enough for a link preview; /field stays the booking page and the video has its own address;
   the three places Aniket asked for link to it or play it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const fv = await import("./field-video.ts");

test("the video and poster are in public/, as described", () => {
  const video = join(ROOT, "public", fv.FIELD_VIDEO.href);
  assert.equal(statSync(video).size, fv.FIELD_VIDEO.bytes, "update the byte count in lib/field-video.ts");
  assert.equal(readFileSync(video).toString("latin1", 4, 8), "ftyp", "an MP4");
  for (const f of [fv.FIELD_VIDEO_POSTER, fv.FIELD_VIDEO_STILL, fv.FIELD_VIDEO_EPL_COVER]) {
    const jpeg = readFileSync(join(ROOT, "public", f));
    assert.equal(jpeg.readUInt16BE(0), 0xffd8, `${f}: a JPEG`);
    assert.ok(jpeg.length < 300_000, `${f}: small enough for a WhatsApp preview`);
  }
});

test("/field is still the booking page, and the video has its own page in the sitemap", () => {
  assert.equal(fv.FIELD_VIDEO_PATH, "/field-video");
  assert.equal(existsSync(join(ROOT, "app/field-video/page.tsx")), true);
  assert.equal(existsSync(join(ROOT, "app/field/page.tsx")), false);
  assert.match(read("next.config.ts"), /source: '\/field', destination: 'https:\/\/app\.orangish\.io\/book-court\/exton-sports\?sport_id=hall%3Afield'/);
  assert.match(read("app/sitemap.ts"), /path: FIELD_VIDEO_PATH/);
});

test("it plays in the EPL page's venue section and is linked once from the home page's Field row", () => {
  const epl = read("app/epl/page.tsx");
  const venue = epl.slice(epl.indexOf('<section id="venue"'), epl.indexOf("</section>", epl.indexOf('<section id="venue"')));
  assert.match(venue, /<FieldVideo [^>]*still=\{FIELD_VIDEO_EPL_COVER\}/);
  const hero = read("app/components/Hero.tsx");
  assert.equal(hero.match(/href=\{FIELD_VIDEO_PATH\}/g).length, 1);
  assert.match(hero, /r\.sport === "Field" && \(\s*<a\s+href=\{FIELD_VIDEO_PATH\}/);
});

test("the player never starts by itself, and can be played with or without the page's script", () => {
  const player = read("app/components/FieldVideo.tsx");
  assert.doesNotMatch(player, /autoPlay/);
  // The cover (no browser controls) is off in the served HTML and only comes on in an effect.
  assert.match(player, /controls=\{!cover\}/);
  assert.match(player, /const \[cover, setCover\] = useState\(false\)/);
  assert.match(player, /aria-label="Play the open field video/);
});
