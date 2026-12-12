"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PLATFORM } from "../components/screen-key";
import { readViewerKey, dropViewerKey } from "../components/viewer-key";
import {
  REQUEST_DEADLINE_MS, SNAPSHOT_EVERY_MS, instantMs, snapshotOutcome, snapshotUrl, stampClock, withDeadline, type PresenceSport,
} from "../components/presence-pure";
import { BOX_FIXTURE_ALIAS } from "../components/presence-fixtures";
import type { PresenceSource } from "../components/useCourtPresence";
import { BG, INK } from "../components/tv-palette";

/* THE PICTURE PART OF A NOT-BOOKED COURT'S TILE (2026-12-12; design 8.4, overrides 1 and 6).
   ──────────────────────────────────────────────────────────────────────────
   What fills it depends on who is looking:

   · A TV INSIDE THE N95's SHELL (`hole`): a dark hole marked data-esc-tile, with "Camera
     starting…" under it. PresenceProvider reports its rectangle to the shell, and the shell
     lays the box's live JPEG of THAT court over it (masked to the court's own floor on the
     box, so no neighbouring court or booked court shows). A court the site draws as a booking
     card has no hole, so it never gets a picture: the box would not serve one anyway.
   · THE OWNER'S BROWSER (`snapshot`, a viewer token and snapshot:true): the platform's latest
     still of the court (C5), fetched with his token every 4 s while the tab is visible, as a
     blob URL, the previous one revoked once the new one has loaded. A 404 is "No picture
     right now"; a 401 forgets the token and stops asking (presence-pure.ts snapshotOutcome).
     Each fetch, body included, is cut off at 8 s, so one hung request cannot freeze the tile.
     Stamped "Snapshot · 8:03:12 PM" from X-Taken-At.
   · ANYTHING ELSE (`placeholder`): a TV at top level (the hand-off held or failed), or the
     owner's view of a court with no still: a drawing of the court, no picture.

   ⛔ No link, button or anything focusable in here: firetv-keeper's key presses could follow
   a link. Colours are literals (tv-palette.ts). */

export type MediaMode = "hole" | "snapshot" | "placeholder";

const HOLE = "#05080D";

export default function MediaTile({ mode, courtId, sport, source, style }: { mode: MediaMode; courtId: string; sport: PresenceSport; source: PresenceSource; style?: CSSProperties }) {
  const frame: CSSProperties = {
    position: "relative", flex: "1 1 0%", minHeight: 0, minWidth: 0, overflow: "hidden",
    borderRadius: "calc(0.47 * var(--vw))", ...style,
  };
  if (mode === "hole") {
    /* data-esc-alias: on a PREVIEW with a fixture only, the same hole under the box's own
       Phase-0 fixture id too (presence-fixtures.ts BOX_FIXTURE_ALIAS), so the shell draws over
       it whichever id set the box's fixture carries. Never on a real answer. */
    return (
      <div data-esc-tile={courtId} data-esc-alias={source === "fixture" ? BOX_FIXTURE_ALIAS[courtId] : undefined} style={{ ...frame, background: HOLE }}>
        <Caption text="Camera starting…" />
      </div>
    );
  }
  if (mode === "snapshot") return <Snapshot courtId={courtId} sport={sport} source={source} frame={frame} />;
  return (
    <div style={{ ...frame, background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.015))" }}>
      <CourtDrawing sport={sport} />
    </div>
  );
}

function Caption({ text }: { text: string }) {
  return (
    <div
      className="text-cond"
      style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "calc(1.5 * var(--vw))", letterSpacing: "0.08em", color: "rgba(255,255,255,0.55)", lineHeight: 1,
      }}
    >
      {text}
    </div>
  );
}

/* A court seen from the end, in outline: a badminton court's lines, or a cricket lane's crease
   and stumps. Muted, so it reads as "no picture here", never as a picture of the court. */
function CourtDrawing({ sport }: { sport: PresenceSport }) {
  const ink = "rgba(255,255,255,0.28)";
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet" aria-hidden style={{ position: "absolute", inset: "12%", width: "76%", height: "76%" }}>
      {sport === "badminton" ? (
        <g fill="none" stroke={ink} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M40 18 H120 L150 92 H10 Z" />
          <path d="M44.5 18 L17 92 M115.5 18 L143 92" />
          <path d="M31 40 H129 M23 62 H137" />
          <path d="M80 18 V40 M80 62 V92" />
          <path d="M27 51 H133" strokeDasharray="3 2.5" />
        </g>
      ) : (
        <g fill="none" stroke={ink} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M58 10 H102 L124 94 H36 Z" />
          <path d="M54 26 H106 M44 78 H116" />
          <path d="M75 26 V17 M80 26 V17 M85 26 V17 M73 78 V64 M80 78 V64 M87 78 V64" />
        </g>
      )}
    </svg>
  );
}

type Snap = { url: string; takenMs: number | null } | null;

function Snapshot({ courtId, sport, source, frame }: { courtId: string; sport: PresenceSport; source: PresenceSource; frame: CSSProperties }) {
  const [shown, setShown] = useState<Snap>(null);
  const [none, setNone] = useState(false);
  const current = useRef<string | null>(null);

  useEffect(() => {
    /* Fixtures (previews only) ask with a token the platform will refuse unless a test routes
       the request; they never forget a real token on that refusal. */
    const token = readViewerKey() ?? (source === "fixture" ? "fixture" : null);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (s: Snap) => {
      const old = current.current;
      current.current = s?.url ?? null;
      setShown(s);
      if (old && old !== current.current) URL.revokeObjectURL(old);
    };
    const load = async () => {
      if (stopped) return;
      if (!token) { setNone(true); return; }
      if (document.visibilityState === "visible") {
        try {
          const got = await withDeadline(REQUEST_DEADLINE_MS, async (signal) => {
            const res = await fetch(snapshotUrl(PLATFORM, courtId), {
              cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
              headers: { Authorization: `Viewer ${token}` },
              signal,
            });
            const what = snapshotOutcome(res.status, res.headers.get("content-type"));
            return what === "show"
              ? { what, blob: await res.blob(), takenMs: instantMs(res.headers.get("x-taken-at")) }
              : { what, blob: null, takenMs: null };
          });
          if (got.what === "show" && got.blob) {
            const url = URL.createObjectURL(got.blob);
            // Swap only once the new picture has decoded, so the tile never flashes empty.
            const img = new Image();
            img.onload = () => {
              if (stopped) { URL.revokeObjectURL(url); return; }
              show({ url, takenMs: got.takenMs });
              setNone(false);
            };
            img.onerror = () => URL.revokeObjectURL(url);
            img.src = url;
          } else {
            show(null);
            setNone(true);
            if (got.what === "expired") {
              // Expired or revoked: forget it (never a real token on a fixture's refusal) and stop.
              if (source !== "fixture") dropViewerKey();
              return;
            }
          }
        } catch {
          show(null); // a network error or the deadline: no picture this time
          setNone(true);
        }
      }
      if (!stopped) timer = setTimeout(load, SNAPSHOT_EVERY_MS);
    };
    timer = setTimeout(load, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (current.current) URL.revokeObjectURL(current.current);
      current.current = null;
    };
  }, [courtId, source]);

  return (
    <div style={{ ...frame, background: "#000" }}>
      {shown ? (
        /* eslint-disable-next-line @next/next/no-img-element -- a blob URL; next/image cannot load one */
        <img src={shown.url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
      ) : (
        <>
          <CourtDrawing sport={sport} />
          {none && <Caption text="No picture right now" />}
        </>
      )}
      {shown && (
        <div
          className="text-cond"
          style={{
            position: "absolute", left: "calc(0.5 * var(--vw))", bottom: "calc(0.5 * var(--vw))",
            fontSize: "calc(1.2 * var(--vw))", letterSpacing: "0.06em", lineHeight: 1, color: INK,
            background: `${BG}C7`, padding: "calc(0.25 * var(--vw)) calc(0.45 * var(--vw))", borderRadius: "calc(0.25 * var(--vw))",
            textTransform: "none",
          }}
        >
          Snapshot{shown.takenMs !== null ? ` · ${stampClock(shown.takenMs)}` : ""}
        </div>
      )}
    </div>
  );
}
