"use client";

import { useEffect, useState } from "react";
import { PLATFORM, readKey } from "./screen-key";
import { readViewerKey, dropViewerKey } from "./viewer-key";
import { isBoxEmbed, onPreview } from "./embed";
import { fixtureBody } from "./presence-fixtures";
import {
  EMBED_POLL_MS, NO_POLL, PAGE_SPORTS, POLL_MS, REQUEST_DEADLINE_MS, currentPresence, drawnSport, holdMs, nextChangeMs, nextPoll, outcomeOf,
  parsePresence, presenceUrl, withDeadline,
  type DrawnSport, type PollOutcome, type PollState, type Presence, type PresenceAs, type PresencePage, type PresenceSport,
} from "./presence-pure";

/* THE UNBOOKED-COURT ANSWER FOR THIS PAGE, POLLED (2026-12-12; presence-pure.ts has the rules).
   ──────────────────────────────────────────────────────────────────────────────────────────
   Who asks, decided once per page load, in this order:
     1. ?presenceFixture=<name> on a PREVIEW (never production; presence-fixtures.ts);
     2. a paired TV: its board key (readKey), Authorization: Bearer;
     3. the owner's browser: his viewer token (#v=, viewer-key.ts), Authorization: Viewer;
     4. anybody else: NOTHING. No request, null, and the page is exactly what it was.
   Every 10 s (5 s inside the box shell) while the page is visible, ONE REQUEST AT A TIME: a
   tab coming back into view while a request is out waits for it, and an answer older than
   the newest one asked is dropped (a sequence number), so an old layout B can never land
   over a newer normal. Each request, body included, is cut off at 8 s (withDeadline, which
   needs no AbortSignal.timeout). What a status means is presence-pure.ts outcomeOf: 401 or
   429 normal at once, anything else a miss; a 401 from a viewer token forgets it (expired or
   revoked) and stops.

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
    /** A request is out: nothing else asks until it is back. */
    let inflight = false;
    /** The newest request's number; an answer to an older one is dropped. */
    let seq = 0;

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
      let status = 0;
      let parsed: Presence | null = null;
      try {
        await withDeadline(REQUEST_DEADLINE_MS, async (signal) => {
          const res = await fetch(presenceUrl(PLATFORM, page), {
            cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
            headers: { Authorization: who.kind === "tv" ? `Bearer ${who.key}` : `Viewer ${who.token}` },
            signal,
          });
          // The body is read only on a 200, inside the same deadline.
          parsed = res.status === 200 ? parsePresence(await res.json(), page, as) : null;
          status = res.status;
        });
      } catch {
        status = 0; // a network error, a body that is not JSON, or the deadline: a miss
        parsed = null;
      }
      const { outcome, stop } = outcomeOf(status, parsed, as);
      if (stop) {
        // Expired or revoked: forget it here; the owner taps "Open my live view" again.
        dropViewerKey();
        dead = true;
      }
      return outcome;
    };

    const poll = async () => {
      if (stopped || dead || inflight) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return schedule();
      inflight = true;
      const mine = ++seq;
      let outcome: PollOutcome;
      try {
        outcome = await ask();
      } finally {
        inflight = false;
      }
      if (stopped || mine !== seq) return;
      state = nextPoll(state, outcome, performance.now());
      redraw();
      schedule();
    };
    const schedule = () => {
      clearTimeout(pollTimer);
      if (!stopped && !dead) pollTimer = setTimeout(poll, pollMs);
    };
    const onVisible = () => {
      // A request already out answers soon enough, and schedules the next itself.
      if (document.visibilityState !== "visible" || stopped || dead || inflight) return;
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
