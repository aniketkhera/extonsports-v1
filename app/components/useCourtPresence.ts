"use client";

import { useEffect, useState } from "react";
import { PLATFORM, readKey } from "./screen-key";
import { readViewerKey, dropViewerKey } from "./viewer-key";
import { isBoxEmbed, onPreview } from "./embed";
import { fixtureBody } from "./presence-fixtures";
import {
  EMBED_POLL_MS, NO_POLL, PAGE_SPORTS, POLL_MS, currentPresence, drawnSport, holdMs, nextChangeMs, nextPoll, parsePresence, presenceUrl,
  type DrawnSport, type PollOutcome, type PollState, type Presence, type PresenceAs, type PresencePage, type PresenceSport,
} from "./presence-pure";

/* THE UNBOOKED-COURT ANSWER FOR THIS PAGE, POLLED (2026-12-12; presence-pure.ts has the rules).
   ──────────────────────────────────────────────────────────────────────────────────────────
   Who asks, decided once per page load, in this order:
     1. ?presenceFixture=<name> on a PREVIEW (never production; presence-fixtures.ts);
     2. a paired TV: its board key (readKey), Authorization: Bearer;
     3. the owner's browser: his viewer token (#v=, viewer-key.ts), Authorization: Viewer;
     4. anybody else: NOTHING. No request, null, and the page is exactly what it was.
   Every 10 s (5 s inside the box shell) while the page is visible, each request time-limited,
   one at a time. A 401 from a viewer token forgets it (expired or revoked) and stops.

   The result is what to DRAW, already decided (the two strikes, the thank-you's end), so the
   boards read a plain value: every sport normal unless a fresh, well-formed answer says
   otherwise. Recomputed when an answer lands and when something is due to end on its own;
   never from the clock during render. */

export type PresenceSource = "tv" | "viewer" | "fixture";

export type PresenceView = {
  source: PresenceSource;
  as: PresenceAs;
  page: PresencePage;
  /** The answer's own: viewer only, the club TVs are not showing this page. */
  shadow: boolean;
  /** A TV may hand over to the box shell now (fixtures never). */
  handoff: boolean;
  sports: Partial<Record<PresenceSport, DrawnSport>>;
  paused: Presence["paused"];
  owner: Presence["owner"];
};

const FETCH_TIMEOUT_MS = 8_000;

type Who =
  | { kind: "tv"; key: string }
  | { kind: "viewer"; token: string }
  | { kind: "fixture"; name: string; as: PresenceAs };

function whoAsks(): Who | null {
  if (onPreview()) {
    try {
      const q = new URLSearchParams(window.location.search);
      const name = q.get("presenceFixture");
      if (name && /^[a-z0-9-]{1,40}$/.test(name)) return { kind: "fixture", name, as: q.get("presenceAs") === "viewer" ? "viewer" : "tv" };
    } catch { /* no fixture */ }
  }
  const key = readKey();
  if (key) return { kind: "tv", key };
  const token = readViewerKey();
  if (token) return { kind: "viewer", token };
  return null;
}

function view(s: PollState, who: Who, page: PresencePage, nowPerf: number, hold: number): PresenceView | null {
  const p = currentPresence(s, nowPerf, hold);
  if (!p) return null;
  const sports: Partial<Record<PresenceSport, DrawnSport>> = {};
  for (const sp of PAGE_SPORTS[page]) sports[sp] = drawnSport(p, sp, s.at, nowPerf);
  return {
    source: who.kind, as: p.as, page, shadow: p.shadow,
    handoff: who.kind === "tv" && p.handoff,
    sports, paused: p.paused, owner: p.owner,
  };
}

export default function useCourtPresence(page: PresencePage | null): PresenceView | null {
  const [drawn, setDrawn] = useState<PresenceView | null>(null);

  useEffect(() => {
    if (!page) return;
    const who = whoAsks();
    if (!who) return;
    const pollMs = isBoxEmbed() ? EMBED_POLL_MS : POLL_MS;
    const hold = holdMs(pollMs);
    let state: PollState = NO_POLL;
    /** Unmounted. */
    let stopped = false;
    /** A viewer token the platform refused: polling ends (the drawn answer is already quiet). */
    let dead = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let dueTimer: ReturnType<typeof setTimeout> | undefined;
    let shown = "null";

    /** Draw what the state says now, and come back when something ends on its own. */
    const redraw = () => {
      if (stopped) return;
      const now = performance.now();
      const v = view(state, who, page, now, hold);
      const sig = JSON.stringify(v);
      if (sig !== shown) { shown = sig; setDrawn(v); }
      clearTimeout(dueTimer);
      const due = nextChangeMs(state, now, hold);
      if (due !== null) dueTimer = setTimeout(redraw, due);
    };

    const ask = async (): Promise<PollOutcome> => {
      if (who.kind === "fixture") {
        const body = fixtureBody(who.name, page, who.as, Date.now());
        const p = body && parsePresence(body, page, who.as);
        return p ? { kind: "ok", presence: p } : { kind: "miss" };
      }
      const as: PresenceAs = who.kind === "tv" ? "tv" : "viewer";
      try {
        const res = await fetch(presenceUrl(PLATFORM, page), {
          cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
          headers: { Authorization: who.kind === "tv" ? `Bearer ${who.key}` : `Viewer ${who.token}` },
          signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(FETCH_TIMEOUT_MS) : undefined,
        });
        if (res.status === 200) {
          const p = parsePresence(await res.json(), page, as);
          return p ? { kind: "ok", presence: p } : { kind: "miss" };
        }
        if (res.status === 401 && who.kind === "viewer") {
          // Expired or revoked: forget it here; the owner taps "Open my live view" again.
          dropViewerKey();
          dead = true;
        }
        if (res.status === 401 || res.status === 429) return { kind: "quiet" };
        return { kind: "miss" };
      } catch {
        return { kind: "miss" };
      }
    };

    const poll = async () => {
      if (stopped || dead) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return schedule();
      const outcome = await ask();
      if (stopped) return;
      state = nextPoll(state, outcome, performance.now());
      redraw();
      schedule();
    };
    const schedule = () => {
      clearTimeout(pollTimer);
      if (!stopped && !dead) pollTimer = setTimeout(poll, pollMs);
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible" || stopped || dead) return;
      clearTimeout(pollTimer);
      pollTimer = setTimeout(poll, 0);
    };

    pollTimer = setTimeout(poll, 0);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(pollTimer);
      clearTimeout(dueTimer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [page]);

  return page ? drawn : null;
}
