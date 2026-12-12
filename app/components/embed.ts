import { useSyncExternalStore } from "react";
import { isBoxEmbedFrom, previewAllowed, shellOrigins } from "./presence-pure";

/* EMBED MODE: THIS PAGE INSIDE THE N95's UNBOOKED SHELL (2026-12-12).
   ──────────────────────────────────────────────────────────────────────────
   While courts are not booked, a keyed TV hands over (UnbookedHandoff.tsx) to the box's LAN
   page http://10.1.10.124:8091/tv/unbooked/<page>. That page frames THIS site full screen at
   https://www.extonsports.com/<page>?embed=box#k=<board key> and lays live JPEG tiles over
   the holes the site reports (orangish-app docs/court-presence.md C8). An https page cannot
   load http LAN pictures; an http page can frame an https one.

   Embed mode is `?embed=box` AND framed (window.top !== window.self). Detected on the CLIENT
   only, so the TV routes stay static: the first paint is the normal board, then layout B.

   Under embed: no heartbeat (the shell beats for this TV, and two pages on one key would trip
   the watchdog), no Silk full screen, no replay or unbooked hand-off (a frame never navigates
   the TV), and presence is polled every 5 s instead of 10 so the 15 s thank-you is seen.
   Everything else runs: the extend codes, the interlude, the band, and the chime and
   announcement code. ⚠️ NOT VERIFIED THAT THEY ARE HEARD: on Silk (the cricket Fire TV) the
   audio unlocks only after a key press inside the page, and firetv-keeper's key presses land
   on the shell's top document, which does not pass that activation into a cross-origin frame.
   So the TIME UP chime and the announcements may be SILENT while the TV is on the shell. That
   is the open Phase-0 test item (override 13; orangish-cameras court-watch README,
   orangish-app docs/court-presence.md), to be checked on the set before switch-on. */

let memo: boolean | undefined;

/** Inside the box shell? Memoised per document load; false on the server. */
export function isBoxEmbed(): boolean {
  if (memo !== undefined) return memo;
  if (typeof window === "undefined") return false;
  let framed = true;
  try { framed = window.top !== window.self; } catch { framed = true; /* a cross-origin top throws: framed */ }
  memo = isBoxEmbedFrom(window.location.search, framed);
  return memo;
}

/** Framed at all (embed or not). A framed page never moves the TV. */
export function isFramed(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.top !== window.self; } catch { return true; }
}

const noop = () => () => {};

/** isBoxEmbed() as React state that agrees with the server render: false, then the truth. */
export function useBoxEmbed(): boolean {
  return useSyncExternalStore(noop, isBoxEmbed, () => false);
}

/** May preview-only things run here (fixtures, a dev shell origin)? Never on production. */
export function onPreview(): boolean {
  if (typeof window === "undefined") return false;
  return previewAllowed(process.env.NEXT_PUBLIC_VERCEL_ENV, window.location.hostname);
}

/** The origins this page posts its tiles to. When the browser can name the frame's parent
 *  (location.ancestorOrigins), only that one, and only if it is allowed; otherwise each
 *  allowed origin (postMessage drops a message whose target origin does not match). */
export function shellTargets(): string[] {
  const allowed = shellOrigins(process.env.NEXT_PUBLIC_UNBOOKED_SHELL_DEV_ORIGIN, onPreview());
  try {
    const anc = (window.location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
    if (anc && anc.length) return allowed.includes(anc[0]) ? [anc[0]] : [];
  } catch { /* fall through */ }
  return allowed;
}

/** Post to the shell. Never throws into the page. */
export function postToShell(msg: unknown): void {
  for (const origin of shellTargets()) {
    try { window.parent.postMessage(msg, origin); } catch { /* the shell is gone or another origin */ }
  }
}
