/* The 2027 cricket league's name, sign-up rules and pay link (lib/eptcl.ts), 2026-12-09.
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
  assert.equal(u.searchParams.get("amount"), "600");
  assert.equal(u.searchParams.get("note"), "EPL 2027 · Exton Strikers");
  assert.equal(u.searchParams.get("name"), "Ravi Kumar");
  assert.equal(u.searchParams.get("email"), "ravi@example.com");
  assert.equal(u.searchParams.get("method"), "card");
  const g = new URL(m.eptclPayUrl());
  assert.equal(g.searchParams.get("note"), "EPL 2027 ·");
  assert.equal(g.searchParams.get("name"), null);
});

test("the pay section's link: team only, no name or email", () => {
  const u = new URL(m.eptclPayUrl({ team: "Fighters XI" }));
  assert.equal(u.searchParams.get("note"), "EPL 2027 · Fighters XI");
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

test("up to 24 teams in 4 groups of 6: 11-13 matches, and the prizes (18 Dec 2026)", () => {
  assert.equal(m.EPTCL_TEAMS, 24);
  // 10 group matches (5 rivals, twice), then a bracket of 8: out in the QF = 11, a finalist = 13.
  assert.equal(m.EPTCL_MIN_MATCHES, 5 * 2 + 1);
  assert.equal(m.EPTCL_MAX_MATCHES, 5 * 2 + 3);
  const f = m.EPTCL_FACTS;
  assert.deepEqual(f.tiers.map((t) => [t.name, t.who, t.rounds]), [
    ["Cup", "1st & 2nd per group", "QF, SF, Final"],
    ["Plate", "3rd & 4th per group", "QF, SF, Final"],
    ["Bowl", "5th & 6th per group", "QF, SF, Final"],
  ]);
  assert.deepEqual(f.prizes.map((p) => [p.name, p.bracket, p.winner, p.runnerUp]), [
    ["Cup", "Bracket 1", "$1,000 cash", "$500 cash"],
    ["Plate", "Bracket 2", "Gift voucher", "Gift voucher"],
    ["Bowl", "Bracket 3", "Gift voucher", "Gift voucher"],
  ]);
  assert.deepEqual(f.prizes.map((p) => p.bracket), f.tiers.map((t) => t.bracket));
  assert.ok(f.format.includes("Up to 24 teams in 4 groups of 6"));
  assert.ok(f.rules.includes("11–13 matches guaranteed per team"));
  // None of the 20-team facts survive anywhere in the list.
  const all = JSON.stringify(f);
  for (const old of ["20 teams", "groups of 5", "97", "9–11", "5th per group"]) assert.ok(!all.includes(old), old);
});

test("registration closes at the end of 31 Dec 2026 ET, or by env", () => {
  assert.equal(m.registrationOpen(Date.parse("2026-12-31T23:59:00-05:00")), true);
  assert.equal(m.registrationOpen(Date.parse("2027-01-01T00:00:00-05:00")), false);
  process.env.EPTCL_REGISTRATION = "closed";
  assert.equal(m.registrationOpen(Date.parse("2026-12-10T12:00:00-05:00")), false);
  delete process.env.EPTCL_REGISTRATION;
});

test("the Open Field flyer shows until the end of Sun 3 Jan 2027 ET", () => {
  assert.equal(m.EPL_OPEN_FIELD_DATES, "Sat Dec 26 and Sun Jan 3, 12–2 PM");
  assert.equal(m.openFieldUpcoming(Date.parse("2026-12-18T16:00:00-05:00")), true);
  assert.equal(m.openFieldUpcoming(Date.parse("2027-01-03T23:59:00-05:00")), true);
  assert.equal(m.openFieldUpcoming(Date.parse("2027-01-04T00:00:00-05:00")), false);
});

test("Zelle is Exton Sports Center's own, byte for byte (orangish-app lib/pay-page.ts)", () => {
  assert.equal(m.EPTCL_ZELLE.payload, "https://enroll.zellepay.com/qr-codes?data=eyJuYW1lIjoiU1FVQVNIIFRJR0VSUyIsInRva2VuIjoiZXh0b24tc3BvcnRzLWNlbnRlciJ9");
  const data = JSON.parse(Buffer.from(new URL(m.EPTCL_ZELLE.payload).searchParams.get("data"), "base64").toString());
  assert.deepEqual(data, { name: "SQUASH TIGERS", token: "exton-sports-center" });
  assert.equal(m.EPTCL_ZELLE.name, data.name);
  assert.equal(m.EPTCL_ZELLE.tag, data.token);
});

test("the league is the Exton Premier League 2027, EPL 2027 for short (2026-12-15)", () => {
  assert.equal(m.EPTCL_NAME, "Exton Premier League 2027");
  assert.equal(m.EPTCL_SHORT, "EPL 2027");
  // The name does not say the sport; whatever shows it where a reader may not know adds this.
  assert.equal(m.EPTCL_SPORT, "Tennis Cricket");
});

/* Nothing a visitor, a sign-up or the club reads may still carry an old name. Comments are
   dropped first (they keep the history, and Aniket's own words); what is left are code names
   and the old addresses next.config.ts forwards, which are not read by anyone. */
test("no old name is left in what people read (2026-12-15)", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const root = new URL("../", import.meta.url);
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const files = [
    ...["app/epl/", "app/eptcl/"].flatMap((d) => readdirSync(new URL(d, root)).filter((f) => /\.tsx?$/.test(f)).map((f) => d + f)),
    "lib/eptcl.ts", "app/api/eptcl/register/route.ts", "app/components/EptclBand.tsx", "app/sitemap.ts",
  ];
  assert.ok(files.includes("app/epl/page.tsx") && files.includes("app/eptcl/EptclSlide.tsx"));
  for (const f of files) {
    const code = strip(readFileSync(new URL(f, root), "utf8"));
    for (const old of [/Tennis Cricket League|Premier Tennis|EPTCL 2027|["'`/]tcl\b(?!-winter)|extonsports\.com\/(tcl|eptcl)/i, /\bTCL\b/]) {
      const at = code.search(old);
      assert.equal(at, -1, `${f}: ...${code.slice(Math.max(0, at - 40), at + 60)}...`);
    }
  }
});

test("the page lives at /epl, and next.config sends the old /tcl and /eptcl there", async () => {
  assert.equal(m.EPTCL_PATH, "/epl");
  const { pathToFileURL } = await import("node:url");
  const cfg = (await import(pathToFileURL(new URL("../next.config.ts", import.meta.url).pathname).href)).default;
  const rules = await cfg.redirects();
  for (const source of ["/tcl", "/eptcl"]) {
    assert.deepEqual(rules.find((r) => r.source === source), { source, destination: m.EPTCL_PATH, permanent: false });
  }
});

/* The home page's band, pinned to the foot of the screen at every width (2026-12-11, Aniket:
   "unpin the bottom band with "Join our mailing list" ... repace that space with "Introducing
   TCL .." band at the bottom of the page. Keep that pinned. Both on the laptopn and mobile
   browsers."). Source checks only: the layout itself was measured in a browser. */
test("home page: the league band is pinned at the bottom, the mailing list is an inline section, the bubble parks on the band", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  const css = read("app/globals.css").replace(/\/\*[\s\S]*?\*\//g, ""); // rules only, not the notes
  const dock = css.match(/\n\.eptcl-band-dock\s*\{([^}]*)\}/)[1];
  for (const d of [/position:\s*fixed/, /left:\s*0/, /right:\s*0/, /bottom:\s*0/, /z-index:\s*40/]) assert.match(dock, d);
  // Nothing of the 10 Dec top placement is left: no sticky, no 64px margin, no top scroll-padding
  // for the band. (Since 18 Dec the holiday gift bar is pinned under the nav, and its own rules,
  // html:has(.holiday-gift-notice), are the only top scroll-padding: see the next test file.)
  assert.doesNotMatch(css, /\.eptcl-band-dock\s*\{[^}]*(sticky|margin-top|top:)/);
  const topPadding = [...css.matchAll(/([^{}]+)\{\s*scroll-padding-top:[^}]*\}/g)].map((m) => m[1].trim());
  assert.ok(topPadding.length > 0 && topPadding.every((sel) => sel === "html:has(.holiday-gift-notice)"), JSON.stringify(topPadding));
  assert.match(css, /\.eptcl-band-room\s*\{\s*padding-bottom:\s*var\(--eptcl-band-h,/);
  // Review, 11 Dec: below md the footer's foot makes room for the 82px booking bubble parked
  // 16px above the band, so the bubble no longer sits on the copyright line at the end.
  // Below md the footer keeps room for the 82px booking bubble at its foot: 98px over the band
  // (82 + its 16px gap), 106px once the band is gone and the bubble drops to 24px.
  assert.match(css, /@media \(width < 48rem\)\s*\{\s*\.home-root > footer\s*\{\s*padding-bottom:\s*106px;\s*\}\s*\.home-root\.eptcl-band-room > footer\s*\{\s*padding-bottom:\s*98px;/);
  // ...and a short screen (a phone held sideways) gets the compact band at any width.
  const short = css.match(/@media \(height <= 500px\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  for (const r of [/\.eptcl-band-row\s*\{[^}]*padding-top:\s*0\.5rem/, /\.eptcl-band-crest\s*\{\s*width:\s*40px/, /\.eptcl-band-facts\s*\{\s*display:\s*none/]) assert.match(short, r);
  const bandSrc = read("app/components/EptclBand.tsx");
  for (const hook of ["eptcl-band-row", "eptcl-band-crest", "eptcl-band-facts"]) assert.match(bandSrc, new RegExp(`className="[^"]*\\b${hook}\\b`));

  const page = read("app/page.tsx");
  const main = page.slice(page.indexOf("<main>"), page.indexOf("</main>"));
  assert.match(main, /<About \/>\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<CtaBanner \/>/, "the sign-up is main's last section, after About");
  // 2026-12-17: except while the holiday gift notice sits under the nav (18 Dec to 3 Jan,
  // lib/holiday-promo.ts) and takes that clearance itself.
  assert.match(main, /<Hero clearNav=\{!holiday\} \/>/, "the hero keeps its own nav clearance unless the holiday notice shows");
  assert.match(page, /\{holiday && <HolidayGiftNotice \/>\}\s*<main>/, "the holiday notice sits between the nav and main");
  assert.ok(page.indexOf("{band && <EptclBand />}") > page.indexOf("<Footer />"), "the band comes after the footer in the markup");
  assert.match(page, /band \? "relative home-root eptcl-band-room" : "relative home-root"/, "the foot is reserved only while the band shows");

  const bar = read("app/components/CtaBanner.tsx");
  assert.match(bar, /id="waitlist"/);
  const classes = [...bar.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})|\bfield =\s*"([^"]*)"/g)].map((x) => x.slice(1).join(" ")).join(" ");
  assert.doesNotMatch(classes, /\b(fixed|sticky)\b/, "the sign-up is not pinned any more");
  assert.doesNotMatch(bar, /position:\s*["']?(fixed|sticky)/);
  // Heading beside the form only from lg: at md (768 to ~880) it squeezed the inputs.
  assert.match(classes, /\blg:flex-row\b/);
  assert.doesNotMatch(classes, /\bmd:(flex-row|max-w-)/);
  assert.match(read("app/components/EptclBandDock.tsx"), /<aside [^>]*aria-label="Announcement"[^>]*className="eptcl-band-dock"[^>]*data-fab-park/);
  const fab = read("app/components/WhatsAppFab.tsx");
  assert.match(fab, /querySelector<HTMLElement>\("\[data-fab-park\]"\)/);
  assert.doesNotMatch(fab, /getElementById\("waitlist"\)/);
});
