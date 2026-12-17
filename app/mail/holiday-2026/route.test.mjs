// The holiday email's web page (Aniket, 17 Dec 2026): the mailer's HTML, minus what only belongs in an
// email, plus noindex. Run with the site's npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// route.ts imports './email-html' without an extension, as Next.js expects; let Node find the .ts file
// (the same hook as app/api/mailing-list-optin/server/server-core.test.mjs).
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

const { EMAIL_HTML } = await import("./email-html.ts");
const { GET, dynamic } = await import("./route.ts");

test("the web version: a whole page, the four banners from the site, no unsubscribe placeholder, noindex", async () => {
  assert.match(EMAIL_HTML, /^<!DOCTYPE html>/);
  assert.match(EMAIL_HTML, /<meta name="robots" content="noindex" \/>/);
  assert.doesNotMatch(EMAIL_HTML, /\{\{|UNSUBSCRIBE|DRAFT, NOT SENT|CAN-SPAM FOOTER/);
  for (const f of ["01-discount", "02-gift", "03-epl", "04-open-field"]) {
    assert.match(EMAIL_HTML, new RegExp(`https://www\\.extonsports\\.com/mail/holiday-2026/${f}\\.jpg`));
  }
  assert.match(EMAIL_HTML, /This is the web version of our holiday email\./);
  assert.match(EMAIL_HTML, /HOLIDAY5/);
  assert.equal(dynamic, "force-static");
  const res = GET();
  assert.equal(res.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(res.headers.get("x-robots-tag"), "noindex");
  assert.equal(await res.text(), EMAIL_HTML);
});
