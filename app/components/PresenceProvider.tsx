"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import useCourtPresence, { type PresenceView } from "./useCourtPresence";
import { useBoxEmbed, postToShell } from "./embed";
import { ownerLine, readyMessage, tilesMessage, endedClock, type PresencePage, type TileRect, type EmbedView } from "./presence-pure";
import { BG, INK, EMBER } from "./tv-palette";

/* ONE POLL PER PAGE, SHARED (2026-12-12).
   ──────────────────────────────────────────────────────────────────────────
   Around a TV's whole page (TvScreen.tsx), like InterludeProvider: the board (SportBoard,
   ReceptionBoard) reads what to draw from here, and UnbookedHandoff reads both that and
   whether the board actually DRAWS layout B (an extend offer on screen defers it, C7.4), so
   the TV is never handed over from a board that is showing something else.

   `page` null (every TV that is not reception, badminton or cricket) asks nothing. With a
   page but no key and no viewer token (the public), nothing is asked either: usePresence is
   null and every board draws exactly what it drew before.

   It adds no DOM of its own, apart from the owner's overlay (his viewer token only). */

const PresenceCtx = createContext<PresenceView | null>(null);
const SetDrawnCtx = createContext<(drawn: boolean) => void>(() => {});
const DrawnCtx = createContext(false);

export function PresenceProvider({ page, children }: { page: PresencePage | null; children: ReactNode }) {
  const presence = useCourtPresence(page);
  const [drawn, setDrawn] = useState(false);
  return (
      <PresenceCtx.Provider value={presence}>
        <SetDrawnCtx.Provider value={setDrawn}>
          <DrawnCtx.Provider value={drawn}>
            {children}
            {page && <EmbedReporter page={page} />}
            {presence && presence.as === "viewer" && <ViewerOverlay p={presence} />}
          </DrawnCtx.Provider>
        </SetDrawnCtx.Provider>
      </PresenceCtx.Provider>
  );
}

/** What this page's sports draw now, or null (no presence: the normal page). */
export function usePresence(): PresenceView | null {
  return useContext(PresenceCtx);
}

/** The board says whether it is drawing layout B right now. One board per page. */
export function useReportUnbookedDrawn(drawn: boolean): void {
  const set = useContext(SetDrawnCtx);
  useEffect(() => { set(drawn); }, [drawn, set]);
  useEffect(() => () => set(false), [set]);
}

/** Is the board drawing layout B (UnbookedHandoff's second condition)? */
export function useUnbookedDrawn(): boolean {
  return useContext(DrawnCtx);
}

/* ── Embed mode: tell the shell where the holes are (C8) ────────────────────
   Every element the board marks data-esc-tile="<court id>" is a hole the box draws a live
   tile over. Their rectangles go to the shell after layout (a frame after any change to the
   page), on resize, and every 5 s as a liveness tick, even when there are none (an offer up,
   the thank-you face): the shell sends the TV back if the ticks stop. Read from the DOM, so
   what is reported is exactly what is drawn. Outside the shell this does nothing. */
const TICK_MS = 5_000;

function EmbedReporter({ page }: { page: PresencePage }) {
  const embed = useBoxEmbed();
  useEffect(() => {
    if (!embed) return;
    let seq = 0;
    let frame = 0;
    const send = () => {
      frame = 0;
      const holes = Array.from(document.querySelectorAll<HTMLElement>("[data-esc-tile]"));
      const rects: TileRect[] = holes.map((el) => {
        const r = el.getBoundingClientRect();
        return { court_id: el.dataset.escTile ?? "", x: r.left, y: r.top, w: r.width, h: r.height };
      });
      const view: EmbedView = rects.length ? "layout_b" : document.querySelector("[data-unbooked-thanks]") ? "thank_you" : "normal";
      seq = (seq + 1) % 1_000_000_000;
      postToShell(tilesMessage(seq, page, view, rects));
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(send); };
    postToShell(readyMessage(page));
    soon();
    const mo = new MutationObserver(soon);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-esc-tile"] });
    window.addEventListener("resize", soon);
    document.fonts?.ready.then(soon).catch(() => {});
    const tick = setInterval(send, TICK_MS);
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", soon);
      clearInterval(tick);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [embed, page]);
  return null;
}

/* ── The owner's overlay (viewer token only) ─────────────────────────────────
   A thin strip across the top of HIS screen: SHADOW when the club TVs are not showing this
   page, any staff pause, and per-court counts for tuning ("Court 2: 3 people, 3:34 in
   showing"). Never on a TV: a TV's answer has no `owner` and never says shadow. */
function ViewerOverlay({ p }: { p: PresenceView }) {
  const counted = p.owner?.courts.filter((c) => c.state && c.state !== "idle" || (c.persons ?? 0) > 0) ?? [];
  const lines = counted.length ? counted.map(ownerLine) : p.owner ? ["No people counted"] : ["No report from the box"];
  const pauses = p.paused.map((x) => `${x.sport ? x.sport[0].toUpperCase() + x.sport.slice(1) : "Every sport"} paused until ${endedClock(x.untilMs)}`);
  return (
    <div
      data-viewer-overlay
      style={{
        position: "fixed", left: 0, right: 0, top: 0, zIndex: 50, pointerEvents: "none",
        display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4em 1.2em",
        padding: "0.35em 1em", fontFamily: "var(--font-cond), sans-serif", fontSize: "clamp(11px, 1.05vw, 18px)",
        letterSpacing: "0.04em", lineHeight: 1.2, color: INK, background: `${BG}EB`,
        borderBottom: `2px solid ${p.shadow ? "#FFB020" : EMBER}`,
      }}
    >
      {p.shadow && <span style={{ color: "#FFB020", fontWeight: 600 }}>SHADOW: the club TVs are not showing this</span>}
      {pauses.map((t) => <span key={t} style={{ color: EMBER }}>{t}</span>)}
      <span style={{ opacity: 0.9 }}>
        {p.owner ? `Box report ${p.owner.reportAgeS} s old · ` : ""}{lines.join(" · ")}
      </span>
    </div>
  );
}
