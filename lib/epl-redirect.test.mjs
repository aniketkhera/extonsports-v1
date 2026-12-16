/* extonsports.com/tcl and /eptcl → /epl, the 2027 cricket league's page, 2026-12-15
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   The page has had three addresses: /eptcl (9 Dec), /tcl (10 Dec, Aniket: "change the url to
   extonsports.com/tcl") and /epl (15 Dec, Aniket: "let's change this to EPL - exton premier
   league"; app/epl/page.tsx, lib/eptcl.ts EPTCL_PATH). Flyers, the QR codes under them, the
   intro video and emails already sent print the first two, so rules in next.config.ts keep
   them working.
   What is pinned, each of which `tsc` would wave through when broken:
     • /tcl and /eptcl are each a PERMANENT (308) redirect STRAIGHT to /epl, from www in one
       hop, the query carried;
     • /tcl/ and /eptcl/ reach the same place (Next's own trailing-slash 308, then the rule);
     • they are EXACT: what is still served from public/eptcl/ (the crest, the QR codes, the
       stream picture, the Zelle QR that sent confirmation emails show) is not redirected —
       every one of those files is walked below;
     • every file address that was live before the move, all 37 of them, still ends at a file
       that exists, in at most one hop;
     • the page is at app/epl/, and nothing is left at app/tcl/ or app/eptcl/page.tsx.
   A fragment (/tcl#register) is the browser's to keep: the Location carries none, so it
   is carried over to /epl#register (RFC 9110 §10.2.2).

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

/** Every file address the site served under /tcl/ and /eptcl/ on 15 Dec 2026, before the page
 *  moved (git ls-tree origin/master public/tcl public/eptcl at 64fef8e). People have linked,
 *  downloaded and forwarded these; sent emails show the Zelle QR; printed codes were made
 *  from the QR files. None may ever answer 404. */
const VENUE = ["lane-backstop", "lane-length", "lanes-overview", "lanes-side", "lane-to-reception", "nets-and-courts", "overhead-nets", "turf-close"];
const LIVE_BEFORE = [
  "/eptcl/eptcl-logo.svg", "/eptcl/qr-eptcl.svg", "/eptcl/qr-tcl.svg", "/eptcl/zelle-qr.png", "/eptcl/zelle-qr.svg",
  "/eptcl/eptcl-2027-draw.pdf", "/eptcl/eptcl-2027-draws.pdf", "/eptcl/eptcl-2027-draw.webp", "/eptcl/tcl-2027-share.jpg",
  "/eptcl/scorer/stream-frame.webp",
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `/eptcl/draws/p${n}.webp`),
  "/tcl/flyer.pdf", "/tcl/flyer.png", "/tcl/video.mp4", "/tcl/video-poster.jpg",
  ...VENUE.flatMap((v) => [`/tcl/venue/venue-${v}-lg.jpg`, `/tcl/venue/venue-${v}-sm.jpg`]),
];

test("next.config: /tcl and /eptcl are ONE permanent (308) rule each, straight to /epl, exact, above the apex rule", async () => {
  const rules = await (await config()).redirects();
  const apex = rules.findIndex((r) => r.source === "/:path*");
  for (const source of ["/tcl", "/eptcl"]) {
    const at = rules.findIndex((r) => r.source === source);
    assert.deepEqual(rules[at], { source, destination: "/epl", permanent: true });
    assert.ok(at < apex, `${source} must come before the apex -> www rule`);
  }
  // No wildcard over either folder: it would take everything still served there with it. The
  // only patterns are the two folders that moved whole, one segment each.
  const under = rules.filter((r) => /^\/(tcl|eptcl)\//.test(r.source));
  assert.deepEqual(under.map((r) => r.source).filter((s) => /[:*(]/.test(s)).sort(), ["/eptcl/draws/:file", "/tcl/venue/:file"]);
  for (const r of under) assert.equal(r.permanent, true, r.source);
  // And nothing sends /epl, or anything under it, anywhere: it is the page and its files.
  assert.deepEqual(rules.filter((r) => /^\/epl\b/.test(r.source)), []);
});

for (const old of ["/tcl", "/eptcl"]) {
  test(`www ${old} is one 308 hop to /epl, the query carried`, async () => {
    const R = await routerRedirects();
    assert.deepEqual(chain(R, `https://www.extonsports.com${old}`), [{ status: 308, location: "/epl" }]);
    assert.deepEqual(chain(R, `https://www.extonsports.com${old}?utm_source=flyer`), [{ status: 308, location: "/epl?utm_source=flyer" }]);
    assert.equal(answer(R, "https://www.extonsports.com/epl"), null);
  });

  test(`${old}/ is Next's trailing-slash 308 to ${old}, then the same 308 to /epl`, async () => {
    const R = await routerRedirects();
    assert.deepEqual(chain(R, `https://www.extonsports.com${old}/`), [
      { status: 308, location: old },
      { status: 308, location: "/epl" },
    ]);
  });

  test(`the apex ${old} reaches www /epl in two 308 hops`, async () => {
    const R = await routerRedirects();
    assert.deepEqual(chain(R, `https://extonsports.com${old}`), [
      { status: 308, location: "/epl" },
      { status: 308, location: "https://www.extonsports.com/epl" },
    ]);
  });
}

test("every file address that was live before the move still ends at a file, in at most one hop", async () => {
  const R = await routerRedirects();
  assert.equal(LIVE_BEFORE.length, 37);
  for (const path of LIVE_BEFORE) {
    const hops = chain(R, `https://www.extonsports.com${path}`);
    assert.ok(hops.length <= 1, `${path}: ${hops.length} hops`);
    if (hops.length) assert.equal(hops[0].status, 308, path);
    const end = hops.length ? hops[0].location : path;
    assert.ok(existsSync(join(ROOT, "public", end)), `${path} ends at ${end}, which is not in public/`);
    assert.equal(end.split(".").pop(), path.split(".").pop(), `${path}: the same kind of file`);
  }
});

test("what is still served from public/eptcl/, and everything in public/epl/, is not redirected", async () => {
  const R = await routerRedirects();
  // The ones the page, the TV slide and the confirmation emails name, at the least.
  const served = ["epl-logo.svg", "qr-epl.svg", "qr-tcl.svg", "qr-eptcl.svg", "zelle-qr.png", "zelle-qr.svg", "scorer/stream-frame.webp"];
  const files = [...served.map((f) => `/eptcl/${f}`), ...filesUnder(join(ROOT, "public/epl")).map((f) => `/epl/${f}`)];
  for (const f of files) {
    assert.ok(existsSync(join(ROOT, "public", f)), `public${f}`);
    assert.equal(answer(R, `https://www.extonsports.com${f}`), null, f);
    // The apex still takes only its usual hop to www, the path untouched.
    assert.deepEqual(chain(R, `https://extonsports.com${f}`), [{ status: 308, location: `https://www.extonsports.com${f}` }], f);
  }
  // Nor anything that merely starts the same.
  for (const p of ["/tcl2027", "/tcl/anything", "/eptcl2027", "/eptcl/anything"]) {
    assert.equal(answer(R, `https://www.extonsports.com${p}`), null, p);
  }
});

/* ⚠️ TODO, 15 Dec 2026: THE NEW FILES. public/epl/'s flyer, video, poster frame, share
   picture and draws, and public/eptcl/qr-epl.svg, went in as COPIES of the TCL ones, so that
   the page, the redirects and these tests work while the new ones are being made. When they
   are in, delete the old files this names and drop `todo` from this test. */
test("the new files replaced their TCL copies, and the old ones are gone", { todo: "add the EPL flyer, video, draws, share picture and QR; then delete the old files" }, async () => {
  const R = await routerRedirects();
  const left = ["public/tcl", "public/eptcl"]
    .filter((d) => existsSync(join(ROOT, d)))
    .flatMap((d) => filesUnder(join(ROOT, d)).map((f) => `/${d.slice("public/".length)}/${f}`))
    .filter((f) => answer(R, `https://www.extonsports.com${f}`));
  assert.deepEqual(left, [], "these can never be served: their addresses redirect");
  const qr = (f) => readFileSync(join(ROOT, "public/eptcl", f), "utf8");
  assert.notEqual(qr("qr-epl.svg"), qr("qr-tcl.svg"), "qr-epl.svg must encode https://www.extonsports.com/epl");
});

test("the page is app/epl/page.tsx, and nothing is left at app/tcl/ or app/eptcl/page.tsx", () => {
  // A page left at either would never be reached (redirects run before the filesystem).
  assert.equal(existsSync(join(ROOT, "app/epl/page.tsx")), true);
  assert.equal(existsSync(join(ROOT, "app/tcl")), false);
  assert.equal(existsSync(join(ROOT, "app/eptcl/page.tsx")), false);
  assert.match(readFileSync(join(ROOT, "lib/eptcl.ts"), "utf8"), /^export const EPTCL_PATH = '\/epl'$/m);
});

test("the TV slide shows extonsports.com/epl, over a QR file for it", () => {
  const slide = readFileSync(join(ROOT, "app/eptcl/EptclSlide.tsx"), "utf8");
  assert.match(slide, /const QR = "\/eptcl\/qr-epl\.svg";/);
  assert.match(slide, /extonsports\.com\/<span>epl<\/span>/);
  assert.match(slide, /alt="QR code: extonsports\.com\/epl"/);
  // qr-epl.svg decodes to https://www.extonsports.com/epl, made as qr-tcl.svg was: segno,
  // error correction M, version 3, 4-module quiet zone.
  assert.match(readFileSync(join(ROOT, "public/eptcl/qr-epl.svg"), "utf8"), /^<\?xml[^>]*\?>\s*<svg [^>]*width="370" height="370"/);
});
