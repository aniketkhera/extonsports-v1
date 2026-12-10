/* EPTCL 2027 sign-up rules and pay link (lib/eptcl.ts), 2026-12-09.
   Run: npm test (node:test on the .ts source; see app/board/board-lib.test.mjs). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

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

delete process.env.NEXT_PUBLIC_ORANGISH_APP_URL;
delete process.env.EPTCL_REGISTRATION;
const m = await import("./eptcl.ts");

const good = { team: "Exton Strikers", name: "Ravi Kumar", email: "Ravi@Example.com ", phone: "(484) 252-2523" };

test("a good registration is cleaned", () => {
  const r = m.parseRegistration(good);
  assert.deepEqual(r, { ok: true, value: { team: "Exton Strikers", name: "Ravi Kumar", email: "ravi@example.com", phone: "+14842522523" } });
});

test("real team names from the 2027 list pass", () => {
  for (const t of ["D'Town 11", "Fighters XI", "KGF Spartons", "Philly Mawale", "CSC Rockerz", "St. Louis Kings", "F2 Boid", "Wildcats"]) {
    assert.equal(m.parseRegistration({ ...good, team: t }).ok, true, t);
  }
});

test("whitespace, including line breaks, collapses to one line", () => {
  const r = m.parseRegistration({ ...good, team: "  D'Town \n 11  " });
  assert.equal(r.ok && r.value.team, "D'Town 11");
});

test("each field fails on its own, first failure reported", () => {
  for (const [field, value] of [
    ["team", ""], ["team", "x"], ["team", "a".repeat(61)], ["team", "visit www.spam.example"],
    ["team", "see https://x.y"], ["team", "<b>Team</b>"], ["team", "12345"], ["team", "Team\u200B"],
    ["name", ""], ["name", "R"], ["email", "nope"], ["email", "a@b"], ["phone", "12345"],
    ["team", "Refund due: visit paypa1-help.com/claim"], ["team", "Call 800-555-0199 now"], ["team", "mail scam@evil.co"],
    ["team", "\u3164\u3164"], ["team", "Te\u00ADam"], ["team", "Te\u2060am"], ["team", "Te\u061Cam"],
    ["phone", "+44 7700 900123"], ["phone", "(184) 252-2523"], ["phone", "484-152-2523"], ["phone", "484 252 2523 ext 4"],
  ]) {
    const r = m.parseRegistration({ ...good, [field]: value });
    assert.equal(r.ok, false, `${field}=${JSON.stringify(value)} should fail`);
    assert.equal(r.field, field);
  }
});

test("US phone formats all normalise", () => {
  for (const p of ["4842522523", "484-252-2523", "+1 484 252 2523", "1 (484) 252-2523", "484.252.2523"]) {
    assert.equal(m.normalizeUsPhone(p), "+14842522523", p);
  }
  assert.equal(m.formatUsPhone("+14842522523"), "(484) 252-2523");
});

test("the pay link is the club's pay page, prefilled", () => {
  const u = new URL(m.eptclPayUrl({ team: "Exton Strikers", name: "Ravi Kumar", email: "ravi@example.com" }));
  assert.equal(`${u.origin}${u.pathname}`, "https://app.orangish.io/pay/exton-sports");
  assert.equal(u.searchParams.get("amount"), "800");
  assert.equal(u.searchParams.get("note"), "EPTCL 2027 · Exton Strikers");
  assert.equal(u.searchParams.get("name"), "Ravi Kumar");
  assert.equal(u.searchParams.get("email"), "ravi@example.com");
  assert.equal(u.searchParams.get("method"), "card");
  const g = new URL(m.eptclPayUrl());
  assert.equal(g.searchParams.get("note"), "EPTCL 2027 ·");
  assert.equal(g.searchParams.get("name"), null);
});

test("the pay section's link: team only, no name or email", () => {
  const u = new URL(m.eptclPayUrl({ team: "Fighters XI" }));
  assert.equal(u.searchParams.get("note"), "EPTCL 2027 · Fighters XI");
  assert.equal(u.searchParams.get("method"), "card");
  assert.equal(u.searchParams.get("name"), null);
  assert.equal(u.searchParams.get("email"), null);
});

test("cleanTeamName is the sign-up's own rule", () => {
  assert.equal(m.cleanTeamName("  D'Town   11 "), "D'Town 11");
  for (const bad of ["", " ", "x", "www.spam.com", "mail me@x.co", "Call 800-555-0199", "T".repeat(61)]) {
    assert.equal(m.cleanTeamName(bad), null, JSON.stringify(bad));
  }
});

test("the longest note fits the pay page's 140 limit", () => {
  assert.ok([...m.payNote("T".repeat(m.TEAM_MAX))].length <= 140);
});

test("registration closes at the end of 31 Dec 2026 ET, or by env", () => {
  assert.equal(m.registrationOpen(Date.parse("2026-12-31T23:59:00-05:00")), true);
  assert.equal(m.registrationOpen(Date.parse("2027-01-01T00:00:00-05:00")), false);
  process.env.EPTCL_REGISTRATION = "closed";
  assert.equal(m.registrationOpen(Date.parse("2026-12-10T12:00:00-05:00")), false);
  delete process.env.EPTCL_REGISTRATION;
});

test("Zelle is Exton Sports Center's own, byte for byte (orangish-app lib/pay-page.ts)", () => {
  assert.equal(m.EPTCL_ZELLE.payload, "https://enroll.zellepay.com/qr-codes?data=eyJuYW1lIjoiU1FVQVNIIFRJR0VSUyIsInRva2VuIjoiZXh0b24tc3BvcnRzLWNlbnRlciJ9");
  const data = JSON.parse(Buffer.from(new URL(m.EPTCL_ZELLE.payload).searchParams.get("data"), "base64").toString());
  assert.deepEqual(data, { name: "SQUASH TIGERS", token: "exton-sports-center" });
  assert.equal(m.EPTCL_ZELLE.name, data.name);
  assert.equal(m.EPTCL_ZELLE.tag, data.token);
});

test("the page lives at /tcl, and next.config sends the old /eptcl there for good (2026-12-10)", async () => {
  assert.equal(m.EPTCL_PATH, "/tcl");
  const { pathToFileURL } = await import("node:url");
  const cfg = (await import(pathToFileURL(new URL("../next.config.ts", import.meta.url).pathname).href)).default;
  const rules = await cfg.redirects();
  assert.deepEqual(rules.find((r) => r.source === "/eptcl"), { source: "/eptcl", destination: m.EPTCL_PATH, permanent: true });
});
