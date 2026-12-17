/* The home page's holiday gift notice (lib/holiday-promo.ts, app/components/HolidayGiftNotice.tsx),
   2026-12-17. Run: npm test (node:test; the .tsx is transpiled with the repo's TypeScript).

   Aniket, 17 Dec 2026: "we should start promoting it tomorrow - 18th. So make it start from the
   18th". From 00:00 on 18 Dec through the end of 3 Jan, Exton time, one link to the buy page
   with the gift tick on and HOLIDAY5 filled in; the league band at the foot is untouched. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    const spec = specifier.startsWith("@/") ? new URL(specifier.slice(2), `file://${ROOT}/`).href : specifier;
    try {
      return nextResolve(spec, context);
    } catch (err) {
      if (err?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?[jt]sx?$/.test(spec)) throw err;
      if (!/^(\.{1,2}\/|file:)/.test(spec)) return nextResolve(spec + ".js", context);
      for (const ext of [".ts", ".tsx"]) {
        try {
          return nextResolve(spec + ext, context);
        } catch {
          /* next extension */
        }
      }
      throw err;
    }
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("file:") || !url.endsWith(".tsx")) return nextLoad(url, context);
    const file = fileURLToPath(url);
    const out = ts.transpileModule(readFileSync(file, "utf8"), {
      fileName: file,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: out.outputText, shortCircuit: true };
  },
});

const { createElement: h } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const H = await import("./holiday-promo.ts");
const B = await import("./booking.ts");
const OWN = "https://www.extonsports.com";
const mod = (p) => import(`../${p}`);
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const textOf = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/* ── the home page's holiday notice ────────────────────────────────────── */

test("the holiday notice shows from 00:00 on 18 Dec through the end of Sun 10 Jan, Exton time", () => {
  const at = (s) => H.holidayGiftNoticeShowing(Date.parse(s));
  assert.equal(at("2026-12-17T23:59:59-05:00"), false);
  assert.equal(at("2026-12-18T00:00:00-05:00"), true);
  assert.equal(at("2026-12-25T09:00:00-05:00"), true);
  assert.equal(at("2027-01-04T00:00:00-05:00"), true);
  assert.equal(at("2027-01-10T23:59:59-05:00"), true);
  assert.equal(at("2027-01-11T00:00:00-05:00"), false);
});

test("the notice names HOLIDAY5 through 3 Jan; from 4 to 10 Jan, the gift with no code", () => {
  for (const d of ["2026-12-18T00:00:00-05:00", "2026-12-25T09:00:00-05:00", "2027-01-03T23:59:59-05:00"]) {
    const t = Date.parse(d);
    assert.equal(H.holidayGiftCode(t), "HOLIDAY5", d);
    assert.equal(H.holidayGiftHref(t), "/court-packs?gift=1&code=HOLIDAY5", d);
    assert.equal(H.holidayGiftText(t), "Give the gift of game time: court packs, 5% off with code HOLIDAY5", d);
  }
  for (const d of ["2027-01-04T00:00:00-05:00", "2027-01-10T23:59:59-05:00"]) {
    const t = Date.parse(d);
    assert.equal(H.holidayGiftCode(t), null, d);
    assert.equal(H.holidayGiftHref(t), "/court-packs?gift=1", d);
    assert.equal(H.holidayGiftText(t), "Give the gift of game time: a court pack, emailed on the day you pick", d);
    assert.doesNotMatch(H.holidayGiftText(t), /HOLIDAY5|NEWYEAR|%/);
  }
});

test("the holiday notice: one link, to the buy page with the gift tick and the code — and the hero gives it the nav's room", async () => {
  const Notice = (await mod("app/components/HolidayGiftNotice.tsx")).default;
  const xmas = Date.parse("2026-12-25T09:00:00-05:00");
  const html = renderToStaticMarkup(h(Notice, { now: xmas }));
  assert.deepEqual(hrefs(html), ["/court-packs?gift=1&code=HOLIDAY5"]);
  assert.match(textOf(html), new RegExp(esc(H.holidayGiftText(xmas))));
  const jan5 = renderToStaticMarkup(h(Notice, { now: Date.parse("2027-01-05T09:00:00-05:00") }));
  assert.deepEqual(hrefs(jan5), ["/court-packs?gift=1"]);
  const page = code(read("app/page.tsx"));
  assert.match(page, /const holiday = holidayGiftNoticeShowing\(\);/);
  assert.match(page, /\{holiday && <HolidayGiftNotice \/>\}/);
  assert.match(page, /<Hero clearNav=\{!holiday\} \/>/);
  // The league band is untouched: still after the footer, still its own switch.
  assert.ok(page.indexOf("{band && <EptclBand />}") > page.indexOf("<Footer />"));
  // The one dated exception to PACKS_LIVE: the standing "Court packs" links stay switched off.
  assert.equal(B.PACKS_LIVE, false);
});

test("the coupon in the notice's link is the coupon shape the buy page applies", async () => {
  const { couponFromQuery } = await import("./my-bookings/coupon.ts");
  const href = H.holidayGiftHref(Date.parse("2026-12-25T09:00:00-05:00"));
  assert.equal(couponFromQuery(new URL(`${OWN}${href}`).searchParams.get("code")), "HOLIDAY5");
  assert.equal(new URL(`${OWN}${H.holidayGiftHref(Date.parse("2027-01-05T09:00:00-05:00"))}`).searchParams.get("code"), null);
});
