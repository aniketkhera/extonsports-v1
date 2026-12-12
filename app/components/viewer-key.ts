import { readKey } from "./screen-key";
import { VIEWER_RE, hashWithoutViewer, viewerFromHash } from "./presence-pure";

/* THE OWNER'S VIEWER TOKEN — how his own browser sees what the TVs see (2026-12-12).
   ──────────────────────────────────────────────────────────────────────────────────
   He taps "Open my live view" on app.orangish.io/admin/tvs (signed in, platform owner only).
   The platform mints a token that lives 12 hours and sends him to
   https://www.extonsports.com/<page>#v=<token> (orangish-app docs/court-presence.md C6).

   Like the TVs' board key (screen-key.ts), it rides in the URL FRAGMENT, which browsers
   never send to a server, is wiped from the address bar at once, and is kept in localStorage
   so plain /reception, /badminton and /cricket work on that device until it expires. It is
   kept under ITS OWN name, exton-viewer-key, never exton-board-key: a viewer token is not a
   TV and must never be sent as one.

   ⛔ A TV WINS. If this device holds a board key too, it is a TV: the viewer token is
   ignored (and not stored), so a TV never asks for pictures (the safe side, C1).

   DROPPED ON THE FIRST 401 (dropViewerKey): expired or revoked, the owner taps the button
   again. Memoised per document load, like readKey. */

const VIEWER_STORE = "exton-viewer-key";

let memo: string | null | undefined;

export function readViewerKey(): string | null {
  if (memo !== undefined) return memo;
  const v = findViewer();
  if (typeof window !== "undefined") memo = v;
  return v;
}

function findViewer(): string | null {
  // First the TV's own key: readKey also wipes a #k= fragment, #v= and all.
  const tv = readKey();
  try {
    const v = viewerFromHash(window.location.hash);
    if (v) {
      if (!tv) {
        try { window.localStorage.setItem(VIEWER_STORE, v); } catch { /* private mode: memory only (the memo) */ }
      }
      window.history.replaceState(null, "", window.location.pathname + window.location.search + hashWithoutViewer(window.location.hash));
      if (!tv) return v;
    }
  } catch { /* fall through to storage */ }
  if (tv) return null;
  try {
    const v = window.localStorage.getItem(VIEWER_STORE);
    return v && VIEWER_RE.test(v) ? v : null;
  } catch {
    return null;
  }
}

/* Whether this page load lost its viewer token to a 401, so the owner's page can say so
   ("Live view expired") instead of quietly turning back into the plain page. A tiny external
   store (PresenceProvider reads it with useSyncExternalStore); React-free, so node --test can
   import this file. */
let expired = false;
const listeners = new Set<() => void>();

export function viewerExpired(): boolean {
  return expired;
}

export function onViewerExpired(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Expired or revoked (a 401 from the platform): forget it on this device. */
export function dropViewerKey(): void {
  memo = null;
  try { window.localStorage.removeItem(VIEWER_STORE); } catch { /* nothing stored */ }
  if (!expired) {
    expired = true;
    for (const fn of [...listeners]) fn();
  }
}
