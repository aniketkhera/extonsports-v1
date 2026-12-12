"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import useCourtPresence, { type PresenceView } from "./useCourtPresence";
import { useBoxEmbed, postToShell } from "./embed";
import { onViewerExpired, viewerExpired } from "./viewer-key";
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

   Its only DOM is a wrapper that is display:contents (no box: the page lays out exactly as
   without it) everywhere but the owner's own browser, and his strip: there the strip sits at
   the top and the wrapper moves the TV picture down under it, so the strip never covers the
   screen's header (date, clock). */

const PresenceCtx = createContext<PresenceView | null>(null);
const SetDrawnCtx = createContext<(drawn: boolean) => void>(() => {});
const DrawnCtx = createContext(false);

const CONTENTS: CSSProperties = { display: "contents" };
const noViewerStore = () => () => {};

export function PresenceProvider({ page, children }: { page: PresencePage | null; children: ReactNode }) {
  const presence = useCourtPresence(page);
  const [drawn, setDrawn] = useState(false);
  /* This page load's viewer token was refused (401, expired or revoked): the owner is told,
     rather than his page quietly turning back into the plain one. Never on a TV (a TV never
     holds a viewer token, viewer-key.ts). */
  const expired = useSyncExternalStore(page ? onViewerExpired : noViewerStore, viewerExpired, () => false);
  const [stripH, setStripH] = useState(0);
  const strip = presence && presence.as === "viewer"
    ? <ViewerOverlay p={presence} onHeight={setStripH} />
    : page && expired ? <ExpiredStrip onHeight={setStripH} /> : null;
  const shift = useStripShift(strip ? stripH : 0);
  return (
      <PresenceCtx.Provider value={presence}>
        <SetDrawnCtx.Provider value={setDrawn}>
          <DrawnCtx.Provider value={drawn}>
            <div data-presence-frame style={shift ?? CONTENTS}>
              {children}
            </div>
            {page && <EmbedReporter page={page} />}
            {strip}
          </DrawnCtx.Provider>
        </SetDrawnCtx.Provider>
      </PresenceCtx.Provider>
  );
}

/* Where the TV picture goes under the owner's strip. The boards draw one 16:9 picture centred
   in the window (tv-palette BOX, sized from the viewport). Where the strip fits in the
   letterbox above it (a phone, a tall window) nothing moves. Otherwise the whole picture is
   scaled to the room under the strip and moved down by the strip's height, so the header's
   date and clock stay in view. A transform, so every size inside stays the TV's own. */
function useStripShift(h: number): CSSProperties | null {
  const [vp, setVp] = useState<{ w: number; h: number } | null>(null);
  const on = h > 0;
  useEffect(() => {
    if (!on) return;
    const read = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [on]);
  if (!on || !vp || vp.h <= 0) return null;
  const picture = Math.min(vp.h, (vp.w * 9) / 16);
  if ((vp.h - picture) / 2 >= h) return null;
  const s = Math.max(0.5, (vp.h - h) / vp.h);
  return { position: "fixed", inset: 0, transform: `translateY(${h}px) scale(${s})`, transformOrigin: "50% 0" };
}

/** Reports an element's height (the strip's) whenever it changes. */
function useHeight(onHeight: (h: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => onHeight(Math.ceil(el.getBoundingClientRect().height));
    report();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(report) : null;
    ro?.observe(el);
    return () => { ro?.disconnect(); onHeight(0); };
  }, [onHeight]);
  return ref;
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
   page), on resize, when a hole changes size, when a web font finishes loading (the banner's
   late Barlow 600 re-fits its lines, which moves the holes with no DOM change), and every 5 s
   as a liveness tick, even when there are none (an offer up, the thank-you face): the shell
   sends the TV back if the ticks stop. Read from the DOM, so what is reported is exactly what
   is drawn. A hole with data-esc-alias (a preview's fixture only) is reported under that id
   too. Outside the shell this does nothing. */
const TICK_MS = 5_000;

function EmbedReporter({ page }: { page: PresencePage }) {
  const embed = useBoxEmbed();
  useEffect(() => {
    if (!embed) return;
    let seq = 0;
    let frame = 0;
    const soon = () => { if (!frame) frame = requestAnimationFrame(send); };
    /* Each hole and the banner, watched for size changes; only newly drawn ones are added (an
       element's first observation fires once), and removed ones are let go. */
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(soon) : null;
    const watched = new Set<Element>();
    const watch = (els: Element[]) => {
      if (!ro) return;
      for (const el of watched) if (!el.isConnected) { ro.unobserve(el); watched.delete(el); }
      for (const el of els) if (!watched.has(el)) { ro.observe(el); watched.add(el); }
    };
    function send() {
      frame = 0;
      const holes = Array.from(document.querySelectorAll<HTMLElement>("[data-esc-tile]"));
      watch([...holes, ...Array.from(document.querySelectorAll("[data-unbooked-banner]"))]);
      const rects: TileRect[] = holes.flatMap((el) => {
        const r = el.getBoundingClientRect();
        const box = { x: r.left, y: r.top, w: r.width, h: r.height };
        const alias = el.dataset.escAlias;
        return [{ court_id: el.dataset.escTile ?? "", ...box }, ...(alias ? [{ court_id: alias, ...box }] : [])];
      });
      const view: EmbedView = rects.length ? "layout_b" : document.querySelector("[data-unbooked-thanks]") ? "thank_you" : "normal";
      seq = (seq + 1) % 1_000_000_000;
      postToShell(tilesMessage(seq, page, view, rects));
    }
    postToShell(readyMessage(page));
    soon();
    const mo = new MutationObserver(soon);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-esc-tile", "data-esc-alias"] });
    window.addEventListener("resize", soon);
    document.fonts?.ready.then(soon).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", soon);
    const tick = setInterval(send, TICK_MS);
    return () => {
      mo.disconnect();
      ro?.disconnect();
      window.removeEventListener("resize", soon);
      document.fonts?.removeEventListener?.("loadingdone", soon);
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
const STRIP: CSSProperties = {
  position: "fixed", left: 0, right: 0, top: 0, zIndex: 50, pointerEvents: "none",
  display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4em 1.2em",
  padding: "0.35em 1em", fontFamily: "var(--font-cond), sans-serif", fontSize: "clamp(11px, 1.05vw, 18px)",
  letterSpacing: "0.04em", lineHeight: 1.2, color: INK, background: BG,
};

function ViewerOverlay({ p, onHeight }: { p: PresenceView; onHeight: (h: number) => void }) {
  const ref = useHeight(onHeight);
  const counted = p.owner?.courts.filter((c) => c.state && c.state !== "idle" || (c.persons ?? 0) > 0) ?? [];
  const lines = counted.length ? counted.map(ownerLine) : p.owner ? ["No people counted"] : ["No report from the box"];
  const pauses = p.paused.map((x) => `${x.sport ? x.sport[0].toUpperCase() + x.sport.slice(1) : "Every sport"} paused until ${endedClock(x.untilMs)}`);
  return (
    <div ref={ref} data-viewer-overlay style={{ ...STRIP, borderBottom: `2px solid ${p.shadow ? "#FFB020" : EMBER}` }}>
      {p.shadow && <span style={{ color: "#FFB020", fontWeight: 600 }}>SHADOW: the club TVs are not showing this</span>}
      {pauses.map((t) => <span key={t} style={{ color: EMBER }}>{t}</span>)}
      <span style={{ opacity: 0.9 }}>
        {p.owner ? `Box report ${p.owner.reportAgeS} s old · ` : ""}{lines.join(" · ")}
      </span>
    </div>
  );
}

/** After his token was refused: one line, until he opens a fresh live view. */
export const VIEWER_EXPIRED_TEXT = "Live view expired: open it again from /admin/tvs";

function ExpiredStrip({ onHeight }: { onHeight: (h: number) => void }) {
  const ref = useHeight(onHeight);
  return (
    <div ref={ref} data-viewer-expired style={{ ...STRIP, borderBottom: `2px solid ${EMBER}` }}>
      <span style={{ color: EMBER, fontWeight: 600 }}>{VIEWER_EXPIRED_TEXT}</span>
    </div>
  );
}
