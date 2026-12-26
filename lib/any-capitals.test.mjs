/* extonsports.com/EPL opens /epl, and the same for the other pages people type, 2026-12-26
   ──────────────────────────────────────────────────────────────────────────────
   Run:  npm test   (node --test; see package.json)

   A page answers only in lowercase, so /EPL was a 404. next.config.ts's rewrites() catch the
   other spellings after the pages have been tried, and app/api/lowercase answers with a 307 to
   the lowercase page. What is pinned:
     • no rule in redirects() touches these pages: sources match in any capitals and run before
       the pages, so one there would send /epl to itself for ever;
     • the rewrites run after the pages (a plain array, or afterFiles/fallback), and match /EPL;
     • each one names a page that exists, and the route answers for exactly the same list;
     • the 307 goes to this site's own page, the query carried, and to nothing else. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(ROOT, "package.json"));
const loadCustomRoutes = require("next/dist/lib/load-custom-routes").default;
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");

const config = async () => (await import(pathToFileURL(join(ROOT, "next.config.ts")).href)).default;
const { GET } = await import(pathToFileURL(join(ROOT, "app/api/lowercase/[page]/route.ts")).href);
const matcher = (source) => getPathMatch(source, { strict: true, removeUnnamedParams: true });
const ask = (page, search = "") => GET(new Request(`https://www.extonsports.com/${page.toUpperCase()}${search}`), { params: Promise.resolve({ page }) });

const PAGES = ["epl", "calendar", "squashopenplay", "court-packs", "ball-machine", "field-video"];

async function lowercaseRules() {
  const { rewrites } = await loadCustomRoutes(await config());
  const is = (r) => r.destination.startsWith("/api/lowercase/");
  assert.deepEqual(rewrites.beforeFiles.filter(is), [], "before the pages, /epl itself would be caught");
  return [...rewrites.afterFiles, ...rewrites.fallback].filter(is);
}

test("one rule per page, after the pages, each naming a page that exists", async () => {
  const rules = await lowercaseRules();
  assert.deepEqual(rules.map((r) => [r.source, r.destination]), PAGES.map((p) => [`/${p}`, `/api/lowercase/${p}`]));
  // A rule whose page is gone would send its own address round and round.
  for (const p of PAGES) assert.ok(existsSync(join(ROOT, "app", p, "page.tsx")), `app/${p}/page.tsx`);
});

test("any capitals match, and only the page itself", async () => {
  const [epl] = await lowercaseRules();
  const m = matcher(epl.source);
  for (const p of ["/EPL", "/Epl", "/ePL"]) assert.ok(m(p), p);
  for (const p of ["/EPL/flyer.pdf", "/EPL2027", "/EPTCL"]) assert.equal(m(p), false, p);
});

test("no redirect touches these pages, in any capitals: it would loop", async () => {
  const { redirects } = await loadCustomRoutes(await config());
  // Rules held to a host (apex -> www) change the host, not the page; Next's own trailing-slash
  // rule needs the slash.
  for (const r of redirects.filter((r) => !r.has)) {
    for (const p of PAGES) for (const path of [`/${p}`, `/${p.toUpperCase()}`]) assert.equal(matcher(r.source)(path), false, `${r.source} catches ${path}`);
  }
});

test("the route sends each page to its lowercase address, the query carried", async () => {
  for (const p of PAGES) {
    const res = await ask(p);
    assert.equal(res.status, 307, p);
    assert.equal(res.headers.get("location"), `/${p}`);
  }
  assert.equal((await ask("epl", "?utm_source=stream&x=a%20b")).headers.get("location"), "/epl?utm_source=stream&x=a%20b");
});

test("anything else is a 404, so it can never send anyone somewhere else", async () => {
  for (const p of ["admin", "EPL", "/evil.example", "%2Fevil.example", "", "constructor"]) {
    const res = await ask(p);
    assert.equal(res.status, 404, p);
    assert.equal(res.headers.get("location"), null, p);
  }
});
