/* extonsports.com/eptcl → /tcl, the 2027 cricket league's page, 2026-12-10
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   Aniket, 10 Dec: "name it Tennis Cricket League", "change the url to extonsports.com/tcl".
   The page moved to /tcl (app/tcl/page.tsx, lib/eptcl.ts EPTCL_PATH), but the flyers, the
   QR codes under them (https://www.extonsports.com/eptcl), the intro video and the emails
   already sent all print /eptcl, so one rule in next.config.ts keeps that address working.
   What is pinned, each of which `tsc` would wave through when broken:
     • /eptcl is a PERMANENT (308) redirect to /tcl, from www in one hop, the query carried;
     • /eptcl/ reaches the same place (Next's own trailing-slash 308, then this rule);
     • it is EXACTLY /eptcl: nothing under /eptcl/ is redirected, because public/eptcl/
       serves the crest, the QR codes, the Zelle QR in the confirmation email, the draw
       images and the PDFs from there — every one of those files is walked below;
     • the page is at app/tcl/, and nothing is left at app/eptcl/page.tsx.
   A fragment (/eptcl#register) is the browser's to keep: the Location carries none, so it
   is carried over to /tcl#register (RFC 9110 §10.2.2).

   The chains are walked with Next's OWN pieces, as lib/waiver-redirect.test.mjs does (see
   there): loadCustomRoutes (which adds the trailing-slash redirect ahead of every rule), the
   router's matcher, matchHas for the host rule and prepareDestination for the Location. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(ROOT, "package.json"));
const loadCustomRoutes = require("next/dist/lib/load-custom-routes").default;
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");
const { matchHas, prepareDestination } = require("next/dist/shared/lib/router/utils/prepare-destination");
const { getRedirectStatus } = require("next/dist/lib/redirect-status");

const config = async () => (await import(pathToFileURL(join(ROOT, "next.config.ts")).href)).default;

/** The redirects as the router holds them: Next's internal ones first, then next.config's. */
async function routerRedirects() {
  const { redirects } = await loadCustomRoutes(await config());
  return redirects.map((r) => ({ ...r, match: getPathMatch(r.source, { strict: true, removeUnnamedParams: true }) }));
}

/** One request through the redirects: { status, location } for the first that matches, or null. */
function answer(redirects, url) {
  const u = new URL(url);
  const query = Object.fromEntries(u.searchParams);
  const req = { headers: { host: u.host } };
  for (const r of redirects) {
    let params = r.match(u.pathname);
    if (params && (r.has || r.missing)) {
      const extra = matchHas(req, query, r.has, r.missing);
      params = extra ? Object.assign(params, extra) : false;
    }
    if (!params) continue;
    const { parsedDestination: d } = prepareDestination({ appendParamsToQuery: false, destination: r.destination, params, query });
    const search = new URLSearchParams(d.query).toString();
    const location = (d.hostname ? `${d.protocol}//${d.host ?? d.hostname}` : "") + d.pathname + (search ? `?${search}` : "");
    return { status: getRedirectStatus(r), location };
  }
  return null;
}

/** Every hop from `url` until an answer is not a redirect or leaves this site. */
function chain(redirects, url) {
  const hops = [];
  for (let at = url; hops.length < 5; ) {
    const a = answer(redirects, at);
    if (!a) return hops;
    hops.push(a);
    const next = new URL(a.location, at);
    if (!/^(www\.)?extonsports\.com$/.test(next.hostname)) return hops;
    at = next.href;
  }
  throw new Error(`more than 5 hops from ${url}`);
}

/** Every file under a directory, as paths relative to it with forward slashes. */
function filesUnder(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (e.isFile()) out.push(relative(dir, join(e.parentPath, e.name)).split("\\").join("/"));
  }
  return out;
}

test("next.config: /eptcl is ONE permanent (308) rule to /tcl, exact, above the apex rule", async () => {
  const rules = await (await config()).redirects();
  const at = rules.findIndex((r) => r.source === "/eptcl");
  assert.deepEqual(rules[at], { source: "/eptcl", destination: "/tcl", permanent: true });
  assert.ok(at < rules.findIndex((r) => r.source === "/:path*"), "/eptcl must come before the apex -> www rule");
  // No wildcard and no second rule: anything that also matched /eptcl/<file> would take the
  // images and PDFs in public/eptcl/ with it.
  assert.deepEqual(rules.filter((r) => /^\/eptcl\b/.test(r.source)).map((r) => r.source), ["/eptcl"]);
  // And nothing sends /tcl anywhere: it is the page.
  assert.deepEqual(rules.filter((r) => /^\/tcl\b/.test(r.source)), []);
});

test("www /eptcl is one 308 hop to /tcl, the query carried", async () => {
  const R = await routerRedirects();
  assert.deepEqual(chain(R, "https://www.extonsports.com/eptcl"), [{ status: 308, location: "/tcl" }]);
  assert.deepEqual(chain(R, "https://www.extonsports.com/eptcl?utm_source=flyer"), [{ status: 308, location: "/tcl?utm_source=flyer" }]);
  assert.equal(answer(R, "https://www.extonsports.com/tcl"), null);
});

test("/eptcl/ is Next's trailing-slash 308 to /eptcl, then the same 308 to /tcl", async () => {
  const R = await routerRedirects();
  assert.deepEqual(chain(R, "https://www.extonsports.com/eptcl/"), [
    { status: 308, location: "/eptcl" },
    { status: 308, location: "/tcl" },
  ]);
});

test("the apex /eptcl reaches www /tcl in two 308 hops", async () => {
  const R = await routerRedirects();
  assert.deepEqual(chain(R, "https://extonsports.com/eptcl"), [
    { status: 308, location: "/tcl" },
    { status: 308, location: "https://www.extonsports.com/tcl" },
  ]);
});

test("nothing under /eptcl/ is redirected: every file in public/eptcl/ is served where it is", async () => {
  const R = await routerRedirects();
  const files = filesUnder(join(ROOT, "public/eptcl"));
  // The ones the page, the TV slide and the confirmation email name, at the least.
  for (const f of ["eptcl-logo.svg", "qr-eptcl.svg", "qr-tcl.svg", "zelle-qr.png", "zelle-qr.svg", "eptcl-2027-draw.webp", "eptcl-2027-draws.pdf", "eptcl-2027-draw.pdf", "draws/p1.webp"]) {
    assert.ok(files.includes(f), `public/eptcl/${f}`);
  }
  for (const f of files) {
    assert.equal(answer(R, `https://www.extonsports.com/eptcl/${f}`), null, f);
    // The apex still takes only its usual hop to www, the path untouched.
    assert.deepEqual(chain(R, `https://extonsports.com/eptcl/${f}`), [{ status: 308, location: `https://www.extonsports.com/eptcl/${f}` }], f);
  }
  // Nor anything that merely starts the same.
  assert.equal(answer(R, "https://www.extonsports.com/eptcl2027"), null);
  assert.equal(answer(R, "https://www.extonsports.com/eptcl/anything"), null);
});

test("the page is app/tcl/page.tsx, and nothing is left at app/eptcl/page.tsx", () => {
  // A page left at /eptcl would never be reached (redirects run before the filesystem).
  assert.equal(existsSync(join(ROOT, "app/tcl/page.tsx")), true);
  assert.equal(existsSync(join(ROOT, "app/eptcl/page.tsx")), false);
  assert.match(readFileSync(join(ROOT, "lib/eptcl.ts"), "utf8"), /^export const EPTCL_PATH = '\/tcl'$/m);
});

test("the TV slide shows extonsports.com/tcl, over a QR file for it", () => {
  const slide = readFileSync(join(ROOT, "app/eptcl/EptclSlide.tsx"), "utf8");
  assert.match(slide, /const QR = "\/eptcl\/qr-tcl\.svg";/);
  assert.match(slide, /extonsports\.com\/<span>tcl<\/span>/);
  assert.doesNotMatch(slide, /<span>eptcl<\/span>|alt="QR code: extonsports\.com\/eptcl"/);
  // qr-tcl.svg decodes to https://www.extonsports.com/tcl (checked with zxing-cpp when it was
  // made: segno, error correction M, version 3, 4-module quiet zone). It must not be a copy
  // of the old code.
  const tcl = readFileSync(join(ROOT, "public/eptcl/qr-tcl.svg"), "utf8");
  assert.notEqual(tcl, readFileSync(join(ROOT, "public/eptcl/qr-eptcl.svg"), "utf8"));
  assert.match(tcl, /^<\?xml[^>]*\?>\s*<svg [^>]*width="370" height="370"/);
});
