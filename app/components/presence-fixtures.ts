/* PREVIEW-ONLY PRESENCE ANSWERS (2026-12-12): ?presenceFixture=<name>.
   ──────────────────────────────────────────────────────────────────────────
   So layout B, the thank-you face and embed mode can be looked at, screenshotted and tested
   on a TV (the Phase-0 test frames a PREVIEW deployment with ?embed=box&presenceFixture=…)
   without the box, the platform or anybody on a court.

   ⛔ NEVER ON PRODUCTION. useCourtPresence only reads the parameter when previewAllowed()
   says so, an allowlist: a Vercel preview build (NEXT_PUBLIC_VERCEL_ENV "preview") or this
   machine (localhost, 127.0.0.1); never a production build, and never extonsports.com or
   www.extonsports.com whatever the environment says. A fixture never hands a TV over to the
   box, and never asks the platform for anything.

   Each fixture is the RAW answer the platform would send (orangish-app docs/court-presence.md
   C4), built against the page's own clock, so it goes through the same strict parser as a
   real one. The court ids are Exton's real ones (the public court feed, 2026-12-12), so the
   booking cards join the real court board on a preview. `?presenceAs=viewer` asks for the
   owner's answer instead of a TV's.

   THE BOX'S OWN FIXTURE IDS (BOX_FIXTURE_ALIAS). In the Phase-0 test the box shell frames a
   preview with ?embed=box&presenceFixture=… and draws a tile only where ITS tile list and
   this page's holes share a court id. court-watch's fixtures (orangish-cameras
   court-watch/fixtures/platform/*.json, tests/helpers.py, 2026-12-12) give the badminton
   courts these same real ids but the cricket lanes synthetic ones
   (c0c0c0c0-0000-4000-8000-00000000000N). So in fixture mode a cricket hole is reported
   under both ids (MediaTile data-esc-alias): the shell draws over it whichever set the box
   carries. Fixture mode only, so only on a preview; a real answer is never aliased. Drop the
   map once both repos carry the real cricket ids. */

import type { PresenceAs, PresencePage, PresenceSport } from "./presence-pure";

export const COURT_IDS = {
  badminton: ["966f0e16-352d-4d08-9ab2-7bd89f3e6026", "94c9d73e-4e4f-4673-8ba6-02d7b80f60c2", "be58cf03-6fa8-4539-a323-be7008c44b85"],
  cricket: ["93a05cd1-a78a-42d7-930e-06910ed14ace", "60aded5f-54b7-41ae-b5c9-4cb0d9a7f0e7", "c1ffc1ac-62c3-4e10-9b01-ebd033c2049d"],
} as const satisfies Record<PresenceSport, readonly string[]>;

/** A real court id, and the id the box's own Phase-0 fixtures give the same court where that
 *  differs (only the cricket lanes). */
export const BOX_FIXTURE_ALIAS: Readonly<Record<string, string>> = {
  [COURT_IDS.cricket[0]]: "c0c0c0c0-0000-4000-8000-000000000001",
  [COURT_IDS.cricket[1]]: "c0c0c0c0-0000-4000-8000-000000000002",
  [COURT_IDS.cricket[2]]: "c0c0c0c0-0000-4000-8000-000000000003",
};

type C = "card" | "alert" | "empty" | "over";
type SportFix = { view: "normal" } | { view: "layout_b"; banner: "not_booked" | "overstay" | "mixed"; courts: [C, C, C]; endedMinAgo?: number } | { view: "thank_you"; leftS: number };
type Fixture = { fresh?: boolean; mode?: "off" | "shadow" | "on"; badminton?: SportFix; cricket?: SportFix };

const N: SportFix = { view: "normal" };
const TY: SportFix = { view: "thank_you", leftS: 12 };

/** name → what each sport shows. A sport a fixture does not name is normal. */
export const FIXTURES: Record<string, Fixture> = {
  /* The approved mock-up: Badminton 1 booked, people on 2 and 3. */
  "badminton-b2-b3": { badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "alert"] } },
  /* People on 2; 3 empty and not booked (the static chip); 1 booked. */
  "badminton-b2": { badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "empty"] } },
  "badminton-all-3": { badminton: { view: "layout_b", banner: "not_booked", courts: ["alert", "alert", "alert"] } },
  /* People on 1; 2 and 3 booked (on a preview, a group on 2 that paid to carry on on 3 reads
     MOVE TO COURT 3 AT 2:00 on its card, as on the normal board). */
  "badminton-b1": { badminton: { view: "layout_b", banner: "not_booked", courts: ["alert", "card", "card"] } },
  /* More courts in use than booked (C7.3, #U > #E > 0). */
  "badminton-mixed": { badminton: { view: "layout_b", banner: "mixed", courts: ["card", "alert", "alert"] } },
  /* Lane 2's booking ended at the top of the hour and the group is still on it. */
  "cricket-overstay-lane2": { cricket: { view: "layout_b", banner: "overstay", courts: ["card", "over", "empty"], endedMinAgo: 8 } },
  "cricket-overstay-2": { cricket: { view: "layout_b", banner: "overstay", courts: ["over", "over", "card"], endedMinAgo: 9 } },
  "cricket-not-booked": { cricket: { view: "layout_b", banner: "not_booked", courts: ["alert", "empty", "card"] } },
  "cricket-mixed": { cricket: { view: "layout_b", banner: "mixed", courts: ["card", "alert", "alert"] } },
  /* An overstay beside a walk-in: the not-booked banner, a TIME ENDED chip on the overstay. */
  "cricket-overstay-and-walkin": { cricket: { view: "layout_b", banner: "not_booked", courts: ["over", "alert", "card"], endedMinAgo: 7 } },
  "reception-badminton": { badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "alert"] }, cricket: N },
  "reception-cricket": { badminton: N, cricket: { view: "layout_b", banner: "overstay", courts: ["card", "over", "empty"], endedMinAgo: 8 } },
  "reception-both": { badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "alert"] }, cricket: { view: "layout_b", banner: "mixed", courts: ["card", "alert", "card"] } },
  "thank-you": { badminton: TY, cricket: TY },
  /* Shadow mode: the owner's viewer sees it (with SHADOW), every TV sees normal. */
  "shadow-b2-b3": { mode: "shadow", badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "alert"] }, cricket: N },
  /* The box's report is stale: every view normal (the parser forces it). */
  stale: { fresh: false, badminton: { view: "layout_b", banner: "not_booked", courts: ["card", "alert", "alert"] }, cricket: N },
  off: { mode: "off" },
};

export function fixtureNames(): string[] {
  return Object.keys(FIXTURES);
}

const iso = (ms: number) => new Date(ms).toISOString();

function sportBody(sport: PresenceSport, f: SportFix | undefined, as: PresenceAs, nowMs: number): Record<string, unknown> {
  if (!f || f.view === "normal") return { view: "normal" };
  if (f.view === "thank_you") return { view: "thank_you", banner: null, thanks_until: iso(nowMs + f.leftS * 1000) };
  const ended = f.endedMinAgo !== undefined ? Math.floor((nowMs - f.endedMinAgo * 60_000) / 60_000) * 60_000 : null;
  return {
    view: "layout_b", banner: f.banner, thanks_until: null,
    courts: f.courts.map((k, i) => {
      const court_id = COURT_IDS[sport][i];
      const label = `${sport.toUpperCase()} ${i + 1}`;
      if (k === "card") return { court_id, label, n: i + 1, display: "card" };
      const alert = k === "alert" || k === "over";
      const over = k === "over";
      return {
        court_id, label, n: i + 1, display: "live", alert,
        reason: over ? "overstay" : alert ? "not_booked" : null,
        ended_at: over && ended !== null ? iso(ended) : null,
        snapshot: as === "viewer" && alert,
      };
    }),
  };
}

/** The raw C4 answer a fixture stands for, or null for an unknown name. */
export function fixtureBody(name: string, page: PresencePage, as: PresenceAs, nowMs: number): Record<string, unknown> | null {
  const f = FIXTURES[name];
  if (!f) return null;
  const sportsOf: Record<PresencePage, PresenceSport[]> = { badminton: ["badminton"], cricket: ["cricket"], reception: ["badminton", "cricket"] };
  const sports: Record<string, unknown> = {};
  let anyLive = false;
  let anySnap = false;
  for (const s of sportsOf[page]) {
    const b = sportBody(s, f[s], as, nowMs);
    sports[s] = b;
    const courts = (b.courts ?? []) as { display: string; snapshot?: boolean }[];
    if (courts.some((c) => c.display === "live")) anyLive = true;
    if (courts.some((c) => c.snapshot)) anySnap = true;
  }
  const viewer = as === "viewer";
  const body: Record<string, unknown> = {
    v: 1, server_now: iso(nowMs), as, page, mode: f.mode ?? "on", fresh: f.fresh ?? true,
    shadow: viewer ? (f.mode ?? "on") !== "on" : false, sports,
    handoff: !viewer && anyLive, snapshots: viewer && anySnap,
  };
  if (viewer) {
    body.paused = [];
    body.owner = {
      report_age_s: 4,
      courts: (["badminton", "cricket"] as const).flatMap((s) => COURT_IDS[s].map((id, i) => {
        const k = f[s] && f[s].view === "layout_b" ? f[s].courts[i] : null;
        const on = k === "alert" || k === "over";
        return { court_id: id, label: `${s.toUpperCase()} ${i + 1}`, sport: s, state: on ? "showing" : "idle", state_s: on ? 214 : 3600, readable: true, persons: on ? 3 : 0, empty_s: on ? 0 : 900, watch: k !== "card" };
      })),
    };
  }
  return body;
}
