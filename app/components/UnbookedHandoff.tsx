"use client";

import { useEffect } from "react";
import { launchTagFrom } from "./screen-pure";
import { readKey } from "./screen-key";
import { isBoxEmbed, isFramed } from "./embed";
import { usePresence, useUnbookedDrawn } from "./PresenceProvider";
import {
  HANDOFF_SETTLE_MS, UNBOOKED_BACK_KEY, UNBOOKED_LOG_KEY, handoffBlocked, noteBack, noteHandoff, parseHandoffLog, unbookedHandoffUrl,
  type PresencePage,
} from "./presence-pure";

/* Sends a keyed TV to the N95's unbooked shell while its page draws layout B (2026-12-12;
   orangish-app docs/court-presence.md C8). Draws nothing.

   THE SHELL is http://10.1.10.124:8091/tv/unbooked/<page>: it frames this very page
   (?embed=box) and lays the live tiles of the courts nobody booked over the holes the page
   reports (embed.ts). A top-level navigation, as ReplayHandoff's is: an https page cannot
   show http LAN pictures, but it can go to an http page that frames it.

   ONLY WHEN ALL OF THESE HOLD:
     · a paired TV (a board key), never a viewer token, never the public;
     · at top level, never inside a frame (the shell's own frame included);
     · the platform says handoff:true (mode on, the page listed, a live court the box can
       draw, no pause, no junior replay on this sport's TV: C4);
     · the board ACTUALLY draws layout B, for HANDOFF_SETTLE_MS (an extend offer on screen
       defers layout B, and so this: C7.4);
     · no back-hold, and no loop (presence-pure.ts handoffBlocked).

   THE BACK-HOLD IS IN localStorage, NOT ONLY IN THE URL (override 13). The shell sends the
   TV back with ?unbooked=back when the alert ends or it cannot draw; that starts a 2-minute
   hold. tv-keeper's hourly relaunch and firetv-keeper's fullscreen reopen load the site's
   own URL with no parameter: the hold still holds, and the loop guard refuses a third
   hand-off inside 10 minutes that did not come back cleanly. Replay keeps its own hold
   (exton-replay-back-at); neither blocks the other. */

/** The hold and the log, or null when this browser will not let the page keep them: then
 *  the TV is never handed over, because nothing could stop a reopen from looping. */
function readHold(): { backAt: number | null; raw: string | null } | null {
  try {
    const b = Number(localStorage.getItem(UNBOOKED_BACK_KEY));
    return { backAt: Number.isFinite(b) && b > 0 ? b : null, raw: localStorage.getItem(UNBOOKED_LOG_KEY) };
  } catch {
    return null;
  }
}

const RECHECK_MS = 15_000;

export default function UnbookedHandoff({ page }: { page: PresencePage }) {
  const presence = usePresence();
  const drawn = useUnbookedDrawn();

  /* Back from the shell: start the hold, mark the last hand-off clean, tidy the URL (the
     launch tag ?k= stays; replaceState keeps the search and drops only `unbooked`). */
  useEffect(() => {
    if (isFramed()) return;
    try {
      const u = new URL(location.href);
      if (u.searchParams.get("unbooked") !== "back") return;
      const now = Date.now();
      try {
        localStorage.setItem(UNBOOKED_BACK_KEY, String(now));
        localStorage.setItem(UNBOOKED_LOG_KEY, JSON.stringify(noteBack(parseHandoffLog(localStorage.getItem(UNBOOKED_LOG_KEY), now))));
      } catch { /* storage refused: readHold refuses every hand-off below, so no loop either */ }
      u.searchParams.delete("unbooked");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch { /* a URL this browser cannot parse: nothing to do */ }
  }, []);

  const ready = !!presence && presence.source === "tv" && presence.handoff && drawn;

  useEffect(() => {
    if (!ready || isFramed() || isBoxEmbed()) return;
    let gone = false;
    const check = () => {
      if (gone) return;
      const key = readKey();
      if (!key) return;
      const now = Date.now();
      const hold = readHold();
      if (!hold) return;
      const log = parseHandoffLog(hold.raw, now);
      if (handoffBlocked(now, hold.backAt, log)) return; // held: looked at again below
      try { localStorage.setItem(UNBOOKED_LOG_KEY, JSON.stringify(noteHandoff(log, now))); } catch { return; /* unrecorded, it could loop */ }
      gone = true;
      location.replace(unbookedHandoffUrl(page, key, launchTagFrom(location.search)));
    };
    /* First after layout B has been up HANDOFF_SETTLE_MS; then, while it stays up, every
       RECHECK_MS, so a TV held by the back-hold or the loop guard goes once the hold ends. */
    const first = setTimeout(check, HANDOFF_SETTLE_MS);
    const every = setInterval(check, RECHECK_MS);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [ready, page]);

  return null;
}
