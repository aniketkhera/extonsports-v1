"use client";

import { useEffect } from "react";
import { launchTagFrom } from "./screen-pure";
import { readKey } from "./screen-key";
import { isBoxEmbed, isFramed } from "./embed";
import { usePresence, useUnbookedDrawn } from "./PresenceProvider";
import {
  HANDOFF_SETTLE_MS, UNBOOKED_BACK_KEY, UNBOOKED_FAILS_KEY, UNBOOKED_LOG_KEY, UNBOOKED_LOOP_KEY,
  backReason, decideHandoff, onBack, parseHandoffLog, parseHold, unbookedHandoffUrl,
  type HoldState, type PresencePage,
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

   THE HOLDS ARE IN localStorage, NOT ONLY IN THE URL (override 13). The shell sends the
   TV back with ?unbooked=back when the alert ends or it cannot draw; that starts a 2-minute
   hold. A back within 60 s of the hand-off is a FAILED hand-off (the shell could not draw on
   this set): it is not a clean return, and the hold doubles with each one in a row (2, 4, 8,
   16 minutes). tv-keeper's hourly relaunch and firetv-keeper's fullscreen reopen load the
   site's own URL with no parameter: the holds still hold, and the loop guard refuses a third
   hand-off inside 10 minutes that did not come back cleanly; once it trips, the TV stays on
   this page's own layout B for 30 minutes (the box's longest alert), so neither a reopen nor
   a shell that cannot draw moves the TV back and forth through an alert. Replay keeps its own
   hold (exton-replay-back-at); neither blocks the other. */

/** The holds and the log, or null when this browser will not let the page keep them: then
 *  the TV is never handed over, because nothing could stop a reopen from looping. */
function readHold(): { hold: HoldState; raw: string | null } | null {
  try {
    const ls = localStorage;
    return {
      hold: parseHold(ls.getItem(UNBOOKED_BACK_KEY), ls.getItem(UNBOOKED_FAILS_KEY), ls.getItem(UNBOOKED_LOOP_KEY)),
      raw: ls.getItem(UNBOOKED_LOG_KEY),
    };
  } catch {
    return null;
  }
}

/** Store the holds (throws if storage refuses; the callers decide what that means). */
function writeHold(h: HoldState): void {
  const put = (k: string, v: number | null) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, String(v)));
  put(UNBOOKED_BACK_KEY, h.backAt);
  put(UNBOOKED_FAILS_KEY, h.fails || null);
  put(UNBOOKED_LOOP_KEY, h.loopUntil);
}

const RECHECK_MS = 15_000;

export default function UnbookedHandoff({ page }: { page: PresencePage }) {
  const presence = usePresence();
  const drawn = useUnbookedDrawn();

  /* Back from the shell: start the hold; mark the last hand-off clean, or failed if the shell
     says so (&why=, a proposed C8 addition) or, saying nothing, it came back within 60 s
     (onBack); tidy the URL (the launch tag ?k= stays; replaceState keeps the search and drops
     only `unbooked` and `why`). */
  useEffect(() => {
    if (isFramed()) return;
    try {
      const u = new URL(location.href);
      if (u.searchParams.get("unbooked") !== "back") return;
      const now = Date.now();
      try {
        const st = readHold();
        if (st) {
          const r = onBack(now, parseHandoffLog(st.raw, now), st.hold, backReason(u.search));
          writeHold(r.hold);
          localStorage.setItem(UNBOOKED_LOG_KEY, JSON.stringify(r.log));
        }
      } catch { /* storage refused: readHold refuses every hand-off below, so no loop either */ }
      u.searchParams.delete("unbooked");
      u.searchParams.delete("why");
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
      const st = readHold();
      if (!st) return;
      const d = decideHandoff(now, st.hold, parseHandoffLog(st.raw, now));
      if (!d.go) {
        // Held: looked at again below. A loop guard's trip is stored as a 30-minute hold.
        if (d.why === "loop") { try { writeHold(d.hold); } catch { /* unstored: the log still refuses for 10 min */ } }
        return;
      }
      try { localStorage.setItem(UNBOOKED_LOG_KEY, JSON.stringify(d.log)); } catch { return; /* unrecorded, it could loop */ }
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
