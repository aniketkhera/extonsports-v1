/* The flyer and video on extonsports.com/tcl, 2026-12-10
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   app/tcl/FlyerVideoSection.tsx shows the Winter flyer and the 30 s intro video on the page
   and links each file in public/tcl/ for download, with its size. What is pinned, each of
   which `tsc` and the build would wave through when broken:
     • every file the section links is in public/tcl/, and the byte count written beside it
       is the file's own (the buttons print the size from it);
     • the video's poster is a 720x1280 colour JPEG (9:16, as the video) under 150,000 bytes;
     • the page mounts the section, and "On this page" links to it;
     • a Share button sits beside each download (ShareButton.tsx), sharing the video as
       video/mp4 and the flyer as the PNG, each a file the section links; what it says
       (app/tcl/share-pure.ts) carries lib/eptcl.ts's facts and the /tcl link, and the
       WhatsApp link encodes all of it with the file's public URL;
     • the share sheet is never awaited behind the file's fetch (iOS drops it). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { registerHooks } from "node:module";

// lib/eptcl.ts imports "./booking" without an extension (as in lib/eptcl.test.mjs).
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(specifier)) throw err;
      return nextResolve(specifier + (/^\.{1,2}\//.test(specifier) ? ".ts" : ".js"), context);
    }
  },
});

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SECTION = readFileSync(join(ROOT, "app/tcl/FlyerVideoSection.tsx"), "utf8");
const PAGE = readFileSync(join(ROOT, "app/tcl/page.tsx"), "utf8");
const SHARE_BUTTON = readFileSync(join(ROOT, "app/tcl/ShareButton.tsx"), "utf8");

/** Width, height and component count from a JPEG's first SOF segment. */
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

test("each linked file is in public/tcl/ at the size the section states", () => {
  const files = [...SECTION.matchAll(/href: "(\/tcl\/[^"]+)", bytes: ([\d_]+)/g)];
  assert.deepEqual(
    files.map((m) => m[1]).sort(),
    ["/tcl/flyer.pdf", "/tcl/flyer.png", "/tcl/video.mp4"],
  );
  for (const [, href, bytes] of files) {
    const path = join(ROOT, "public", href);
    assert.ok(existsSync(path), `${href} is missing from public/`);
    assert.equal(statSync(path).size, Number(bytes.replaceAll("_", "")), `${href}: update its bytes in FlyerVideoSection.tsx`);
  }
});

test("the poster is a 720x1280 colour JPEG under 150,000 bytes", () => {
  assert.match(SECTION, /const POSTER = "\/tcl\/video-poster\.jpg"/);
  const path = join(ROOT, "public/tcl/video-poster.jpg");
  const buf = readFileSync(path);
  assert.deepEqual(jpegSize(buf), { width: 720, height: 1280, components: 3 });
  assert.ok(statSync(path).size < 150_000, `poster is ${statSync(path).size} bytes`);
});

test("the video never autoplays, and loads only its metadata up front", () => {
  assert.doesNotMatch(SECTION, /autoPlay/);
  assert.match(SECTION, /preload="metadata"/);
  assert.match(SECTION, /playsInline/);
});

test("the page mounts the section and links to it from On this page", () => {
  assert.match(PAGE, /<FlyerVideoSection \/>/);
  assert.match(PAGE, /\["#flyer", "Flyer & video"\]/);
  assert.match(SECTION, /id="flyer"/);
});

test("a Share button beside each download, sharing the video and the flyer PNG", () => {
  const shares = [
    ...SECTION.matchAll(/<ShareButton label="([^"]+)" href=\{(\w+)\.href\} fileName="([^"]+)" type="([^"]+)" className=\{OUTLINED\} \/>/g),
  ].map((m) => m.slice(1));
  assert.deepEqual(shares, [
    ["Share the video", "VIDEO", "TCL-Winter-2027-video.mp4", "video/mp4"],
    ["Share the flyer", "FLYER_PNG", "TCL-Winter-2027-flyer.png", "image/png"],
  ]);
  // Each right after its downloads.
  assert.ok(SECTION.indexOf('label="Share the video"') > SECTION.indexOf("Download the video (MP4)"));
  assert.ok(SECTION.indexOf('label="Share the flyer"') > SECTION.indexOf("Flyer image (PNG)"));
  assert.match(SHARE_BUTTON, /^"use client";/);
});

test("the share text carries lib/eptcl.ts's facts and the /tcl link", async () => {
  const share = await import("../app/tcl/share-pure.ts");
  const eptcl = await import("./eptcl.ts");
  assert.equal(share.SHARE_TITLE, "Exton Premier Tennis Cricket League – Winter 2027");
  assert.equal(
    share.SHARE_TEXT,
    `${eptcl.EPTCL_TEAMS} teams · ${eptcl.EPTCL_MIN_MATCHES}–${eptcl.EPTCL_MAX_MATCHES} matches · $${eptcl.EPTCL_FEE_DOLLARS} a team · register by Dec 31: https://www.extonsports.com${eptcl.EPTCL_PATH}`,
  );
  assert.match(eptcl.EPTCL_DEADLINE_LABEL, /^December 31,/);
  assert.equal(share.absoluteUrl("/tcl/video.mp4"), "https://www.extonsports.com/tcl/video.mp4");
  const wa = new URL(share.whatsappHref("https://www.extonsports.com/tcl/flyer.png"));
  assert.equal(wa.origin + wa.pathname, "https://wa.me/");
  assert.equal(wa.searchParams.get("text"), `${share.SHARE_TITLE}\n${share.SHARE_TEXT}\nhttps://www.extonsports.com/tcl/flyer.png`);
});

test("the share sheet opens inside the tap, never behind the file's fetch", () => {
  const onClick = SHARE_BUTTON.slice(SHARE_BUTTON.indexOf("const onClick = "), SHARE_BUTTON.indexOf("const onCopy = "));
  assert.ok(onClick.length > 100, "onClick found");
  assert.doesNotMatch(onClick, /\bawait\b|\basync\b|\.then\(/);
  assert.match(onClick, /navigator\.share\(data\)/);
  assert.match(SHARE_BUTTON, /new IntersectionObserver\(/);
});
