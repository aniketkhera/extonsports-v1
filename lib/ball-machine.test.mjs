/* extonsports.com/ball-machine, the cricket ball machine's how-to, 2026-12-18
   ──────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   orangish-app links Exton's booking page and booking emails here (features.ball_machine_video_url),
   so what is pinned is what a broken deploy would lose without tsc or the build noticing:
     • the page is at /ball-machine, and the sitemap lists it;
     • the video, the guide and the poster are in public/, at the addresses lib/ball-machine.ts
       gives, with the byte counts it prints (a new file with an old count would print a wrong
       size);
     • the video is an MP4 (ftyp box) and the poster a 1280x720 colour JPEG under 300,000 bytes
       (WhatsApp skips larger previews); the guide is a PDF;
     • the page plays the video inline with a poster, opens the guide, and gives the poster to
       both link previews;
     • the page quotes no price: the booking page does, so the two cannot disagree. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = readFileSync(join(ROOT, "app/ball-machine/page.tsx"), "utf8");
const SITEMAP = readFileSync(join(ROOT, "app/sitemap.ts"), "utf8");
const bm = await import("./ball-machine.ts");

function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, "JPEG SOI marker");
  for (let at = 2; at + 4 <= buf.length; ) {
    assert.equal(buf[at], 0xff, `marker at byte ${at}`);
    const marker = buf[at + 1];
    const length = buf.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7), components: buf[at + 9] };
    }
    at += 2 + length;
  }
  throw new Error("no SOF segment");
}

const pub = (href) => join(ROOT, "public", href);

test("the address the booking page links to: /ball-machine, in the sitemap", () => {
  assert.equal(bm.BALL_MACHINE_PATH, "/ball-machine");
  assert.equal(existsSync(join(ROOT, "app/ball-machine/page.tsx")), true);
  assert.match(SITEMAP, /BALL_MACHINE_PATH/);
  assert.match(SITEMAP, /from ['"]\.\.\/lib\/ball-machine['"]/);
});

test("the video, the guide and the poster are there, with the sizes the page prints", () => {
  for (const f of [bm.BALL_MACHINE_VIDEO, bm.BALL_MACHINE_GUIDE]) {
    assert.match(f.href, /^\/ball-machine\//);
    assert.equal(existsSync(pub(f.href)), true, f.href);
    assert.equal(statSync(pub(f.href)).size, f.bytes, `${f.href}: update the byte count in lib/ball-machine.ts`);
  }
  const video = readFileSync(pub(bm.BALL_MACHINE_VIDEO.href));
  assert.equal(video.toString("latin1", 4, 8), "ftyp", "an MP4");
  assert.equal(readFileSync(pub(bm.BALL_MACHINE_GUIDE.href)).toString("latin1", 0, 5), "%PDF-", "a PDF");
  const poster = readFileSync(pub(bm.BALL_MACHINE_POSTER));
  assert.deepEqual(jpegSize(poster), { width: 1280, height: 720, components: 3 });
  assert.ok(poster.length < 300_000, `${poster.length} bytes`);
});

test("the page plays the video inline, opens the guide and shares the poster", () => {
  assert.match(PAGE, /<video[\s\S]*?playsInline[\s\S]*?poster=\{BALL_MACHINE_POSTER\}/);
  assert.match(PAGE, /<source src=\{BALL_MACHINE_VIDEO\.href\} type="video\/mp4" \/>/);
  assert.match(PAGE, /href=\{BALL_MACHINE_GUIDE\.href\}/);
  assert.match(PAGE, /openGraph:[\s\S]*?images: \[\{ url: BALL_MACHINE_POSTER/);
  assert.match(PAGE, /twitter:[\s\S]*?images: \[BALL_MACHINE_POSTER\]/);
});

test("five steps and the safety list, and no price anywhere on the page", () => {
  assert.equal(bm.BALL_MACHINE_STEPS.length, 5);
  assert.deepEqual(bm.BALL_MACHINE_STEPS.map((s) => s.title), ["Aim it", "Set the speed", "Swing and spin", "Load the feeder", "Switch on, then feed"]);
  assert.ok(bm.BALL_MACHINE_SAFETY.some((t) => /helmet/.test(t)));
  assert.ok(bm.BALL_MACHINE_SAFETY.some((t) => /in front of the machine/.test(t)));
  // Tennis or leather (Aniket, 18 Dec: "the ball machine can be used for leather ball too"), and
  // with leather, more than a helmet.
  assert.match(PAGE, /tennis or leather balls/);
  assert.ok(bm.BALL_MACHINE_STEPS.some((s) => s.points.some((t) => /12 balls, tennis or leather/.test(t))));
  assert.ok(bm.BALL_MACHINE_SAFETY.some((t) => /Leather balls: pads and gloves/.test(t)));
  const words = [PAGE, JSON.stringify(bm.BALL_MACHINE_STEPS), JSON.stringify(bm.BALL_MACHINE_SAFETY)].join("\n");
  assert.doesNotMatch(words, /\$\s?\d/, "no price on the how-to page");
});

test("fileSize prints MB to one place and KB whole", () => {
  assert.equal(bm.fileSize(4_521_680), "4.5 MB");
  assert.equal(bm.fileSize(91_651), "92 KB");
});

test("the home page: the machine and its rate in the Cricket and Squash rows, how to get one under the table", async () => {
  const hero = readFileSync(join(ROOT, "app/components/Hero.tsx"), "utf8");
  const { COURT_RATES } = await import("./rates.ts");
  assert.equal(bm.BALL_MACHINE_RATE, 20);
  // Cricket leaves the list while its machine is out for repair (2026-12-19), and the words go with it.
  assert.deepEqual([...bm.BALL_MACHINE_SPORTS], bm.CRICKET_MACHINE_OUT ? ["Squash"] : ["Cricket", "Squash"]);
  assert.match(hero, /CRICKET_MACHINE_OUT \? "Squash ball machine: call" : "Ball machine: add one when you book a cricket lane, or call"/);
  for (const s of bm.BALL_MACHINE_SPORTS) assert.ok(COURT_RATES.some((r) => r.sport === s), `${s} is a rate row`);
  // In the row, under the line on what the space is; words only (a row's link is covered by the
  // price on a phone).
  const row = hero.slice(hero.indexOf("{r.feature}"), hero.indexOf('{r.sport === "Field" && ('));
  assert.match(row, /BALL_MACHINE_SPORTS\.includes\(r\.sport\)/);
  assert.match(row, /Ball machine \$\{BALL_MACHINE_RATE\}\/hr/);
  assert.doesNotMatch(row, /<a\s/);
  // Under the table: the page's link, once, and the phone number squash needs until it can add one online.
  assert.equal(hero.match(/href=\{BALL_MACHINE_PATH\}/g).length, 1);
  const note = hero.slice(hero.indexOf("{RATE_FOOTNOTE}"));
  const p = note.slice(0, note.indexOf("</motion.p>"));
  assert.match(p, /<a\s+href=\{BALL_MACHINE_PATH\}/);
  assert.match(p, /href=\{`tel:\$\{CONTACT_PHONE_E164\}`\}/);
});
