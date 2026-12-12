"use client";

import type { CSSProperties } from "react";
import { useTick } from "../components/ticker";
import { secondTicker } from "../components/ScreenChrome";
import { useTimeUpChime } from "../components/TimeUpChime";
import { usePresence } from "../components/PresenceProvider";
import { useBoxEmbed } from "../components/embed";
import { nudgeFace, asWritten, clubNow, SESSION_TEXT, type NudgeFace } from "../board/board-lib";
import { INK, EMBER, ORANGE, RULE_SOFT, MUTED, NB_DIM, UNBOOKED_AMBER } from "../components/tv-palette";
import {
  bannerCopy, cardEntry, chipFace, courtName, tileTitle, THANKS_MAIN, THANKS_SUB,
  type Banner, type LiveCourt, type PresenceCourt, type PresenceSport, type Line,
} from "../components/presence-pure";
import type { PresenceSource } from "../components/useCourtPresence";
import MediaTile, { type MediaMode } from "./MediaTile";
import { CourtBoxes, FitLine, footFace, quarterMinuteTicker, type Entry, type Panel } from "./ReceptionBoard";
import s from "./unbooked.module.css";

/* LAYOUT B — THE UNBOOKED-COURT TAKEOVER, DRAWN (2026-12-12).
   ──────────────────────────────────────────────────────────────────────────
   Aniket's decisions (12 Dec): the badminton TV shows its header, a banner, ALL THREE courts
   in numeric order and its band, for any badminton court played with no booking; the cricket
   TV the same with its lanes; reception swaps only the affected sport's box for tiles of the
   courts in the alert. The look is the approved mock-ups' (scratchpad mockups
   badminton-B-all-courts.png, reception-B-box-swap.png, the glow GIF), in this screen's own
   --vw / --vh so it is the same picture on the 55" and the 75" and in a laptop window.

   What each court is comes from the platform only (presence-pure.ts):
     · a BOOKED court is a card with just its booking — BOOKED, who, the hours — from this
       site's own court board, and NO picture. Never "No camera on booked courts": the club
       records continuously, so it would be untrue (override 8);
     · a court nobody booked is a tile: the live picture (MediaTile), its name, and a red NOT
       BOOKED chip that breathes where people are, or holds still on an empty one (override 9);
       TIME ENDED 8:00 PM on an overstay.

   The booked card keeps the board's OFF COURT countdown, its note (NEXT GROUP AT 7 PM, FREE
   AFTER), MOVE TO COURT 3 AT 2:00 for a group that paid to carry on elsewhere, and its TIME UP
   chime (CardTime, through ReceptionBoard's own footFace), so a group whose booking is ending
   is told exactly what the normal board would tell it, even while layout B is up. Reception's
   ON NOW strip says the same (StripFoot).

   Words: presence-pure.ts bannerCopy / chipFace (owner decisions; ⛔ no arrows, never
   "infraction"). Colours: literals from tv-palette.ts, never --color-* tokens. */

/* The mock-ups were drawn in CSS px at 1280x720 (the sets' browsers' size), so one --vw is
   12.8 of their px: 52 px type is 4.06 --vw. */
const vw = (n: number) => `calc(${n} * var(--vw))`;
const vh = (n: number) => `calc(${n} * var(--vh))`;

/** A calendar with a plus: "book". Drawn, so no TV font can turn it into a box. */
function BookIcon({ size }: { size: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke={UNBOOKED_AMBER} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ width: size, height: size, flex: "none", display: "block" }}>
      <rect x="6" y="9" width="36" height="33" rx="5" />
      <path d="M6 19h36M16 5v8M32 5v8" />
      <path d="M24 25v12M18 31h12" strokeWidth="3.4" />
    </svg>
  );
}

function LineText({ line }: { line: Line }) {
  return (
    <>
      {line.text}
      {line.accent && <span style={{ color: ORANGE, fontWeight: 600 }}>{line.accent}</span>}
      {line.tail}
    </>
  );
}

/** The sport TV's banner: the approved mock-up's amber box with the calendar. */
export function UnbookedBanner({ sport, banner, courts }: { sport: PresenceSport; banner: Banner; courts: readonly PresenceCourt[] }) {
  const copy = bannerCopy(sport, banner, courts);
  return (
    <div
      data-unbooked-banner={banner}
      style={{
        flex: "none", display: "flex", alignItems: "center", gap: vw(2.03), minWidth: 0,
        padding: `${vh(3.95)} ${vw(2.34)} ${vh(3.95)} ${vw(2.03)}`,
        border: `${vw(0.31)} solid ${UNBOOKED_AMBER}`, borderRadius: vw(0.94),
        background: "radial-gradient(120% 90% at 50% -20%, rgba(255,176,32,0.20) 0%, rgba(255,176,32,0) 70%), linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.02) 100%)",
        boxShadow: `0 0 ${vw(1.25)} rgba(255,176,32,0.28), 0 ${vh(1.39)} ${vw(2.03)} rgba(0,0,0,0.55)`,
      }}
    >
      <BookIcon size={vw(7.19)} />
      <div style={{ display: "flex", flexDirection: "column", gap: vh(1.39), minWidth: 0, flex: 1 }}>
        <FitLine style={{ fontFamily: "var(--font-body), sans-serif", textTransform: "none", letterSpacing: 0, fontWeight: 600, fontSize: `calc(4.06 * var(--vw) * var(--fit, 1))`, lineHeight: 1.08, color: INK }}>
          {copy.main}
        </FitLine>
        <FitLine style={{ fontFamily: "var(--font-body), sans-serif", textTransform: "none", letterSpacing: 0, fontWeight: 500, fontSize: `calc(2.19 * var(--vw) * var(--fit, 1))`, lineHeight: 1.25, color: "rgba(255,255,255,0.92)" }}>
          <LineText line={copy.sub} />
        </FitLine>
      </div>
    </div>
  );
}

/* ── One court ─────────────────────────────────────────────────────────── */

type Size = { title: number; chip: number; row: number; pad: number; edge: number };
const BIG: Size = { title: 2.66, chip: 1.56, row: 3.44, pad: 0.7, edge: 0.31 };
const COMPACT: Size = { title: 1.9, chip: 1.05, row: 2.7, pad: 0.5, edge: 0.2 };

/** The chip: red, breathing (unbooked.module.css) where people are; held still on an empty
 *  court. Only the chip moves on this screen. */
export function NotBookedChip({ court, size }: { court: LiveCourt; size: Size }) {
  const face = chipFace(court);
  return (
    <span
      data-chip={face.glow ? "glow" : "static"}
      className={`text-cond${face.glow ? ` ${s.glow}` : ""}`}
      style={{
        flex: "none", whiteSpace: "nowrap", fontWeight: 600, fontSize: vw(size.chip), lineHeight: 1, letterSpacing: "0.07em", color: INK,
        padding: `${vw(size.chip * 0.35)} ${vw(size.chip * 0.6)} ${vw(size.chip * 0.4)}`, borderRadius: "999px",
        background: NB_DIM,
      }}
    >
      {face.text}
    </span>
  );
}

function TileTitle({ text, dim, size }: { text: string; dim?: boolean; size: Size }) {
  return (
    <span className="text-cond" style={{ fontWeight: 500, fontSize: vw(size.title), lineHeight: 1, letterSpacing: "0.06em", color: dim ? "rgba(255,255,255,0.55)" : INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>
      {text}
    </span>
  );
}

/** Which picture a live tile gets, by who is looking (MediaTile). */
function mediaMode(source: PresenceSource, as: "tv" | "viewer", embed: boolean, court: LiveCourt): MediaMode {
  if (as === "tv") return embed && source !== "viewer" ? "hole" : "placeholder";
  return court.snapshot ? "snapshot" : "placeholder";
}

/** `short` (reception): the box's title already names the sport, so the tile says COURT 2 /
 *  LANE 2, and its header may wrap the chip under the name rather than cut either. */
export function LiveTile({ sport, court, size = BIG, short = false }: { sport: PresenceSport; court: LiveCourt; size?: Size; short?: boolean }) {
  const presence = usePresence();
  const embed = useBoxEmbed();
  const mode = presence ? mediaMode(presence.source, presence.as, embed, court) : "placeholder";
  const hot = court.alert;
  return (
    <div
      data-unbooked-court={court.courtId}
      data-alert={hot ? "true" : "false"}
      style={{
        display: "flex", flexDirection: "column", gap: vw(size.pad * 0.85), minHeight: 0, minWidth: 0,
        borderRadius: vw(0.94), padding: `${vw(size.pad)} ${vw(size.pad * 1.1)} ${vw(size.pad * 1.1)}`,
        border: `${vw(size.edge)} solid ${hot ? UNBOOKED_AMBER : "rgba(255,255,255,0.40)"}`,
        background: hot
          ? "radial-gradient(120% 75% at 50% -12%, rgba(255,176,32,0.16) 0%, rgba(255,176,32,0) 72%), linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 45%, rgba(255,255,255,0.02) 100%)"
          : "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)",
        boxShadow: hot ? `0 0 ${vw(1.25)} rgba(255,176,32,0.40), 0 ${vh(1.39)} ${vw(2.03)} rgba(0,0,0,0.6)` : `0 ${vh(1.39)} ${vw(2.03)} rgba(0,0,0,0.5)`,
      }}
    >
      <div style={{ ...(short ? { minHeight: vw(size.row), flexWrap: "wrap" as const, rowGap: vw(0.4) } : { height: vw(size.row) }), flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: vw(0.52), minWidth: 0 }}>
        <TileTitle text={short ? courtName(sport, court).toUpperCase() : tileTitle(sport, court)} size={size} />
        <NotBookedChip court={court} size={size} />
      </div>
      <MediaTile mode={mode} courtId={court.courtId} sport={sport} source={presence?.source ?? "tv"} />
    </div>
  );
}

/* ── A booked court: its booking, no picture ───────────────────────────── */

/** An entry's countdown face this second, on the header clock's ticker ("none" without one,
 *  so a plain booking does not re-render every second). The TIME UP chime rings from here
 *  while layout B hides the NOW area (the same call NudgedFoot makes, so a chime is claimed
 *  once whichever draws it). */
function useEntryFace(e: Entry, sport: string): NudgeFace {
  const ms = useTick(secondTicker);
  const n = e.nudge;
  const face: NudgeFace = n && ms ? nudgeFace(n.kind, n.endMs - ms) : { kind: "none" };
  useTimeUpChime(sport, n?.endMs ?? 0, face.kind, n ? ms : 0, !e.brand);
  return face;
}

/** The booking's hours, or its countdown and note when it has one: exactly the NOW area's
 *  words (footFace), shrunk to the card's width where they would run past it. */
function CardTime({ e, sport, size }: { e: Entry; sport: string; size: number }) {
  const face = useEntryFace(e, sport);
  const f = footFace(e, sport, face, e.nudge, { scan: false });
  const centred: CSSProperties = { alignSelf: "stretch", textAlign: "center" };
  return (
    <>
      <FitLine style={{ ...centred, fontSize: `calc(${size} * var(--vw) * var(--fit, 1))`, letterSpacing: "0.02em", lineHeight: 1.05, color: face.kind === "none" ? "rgba(255,255,255,0.86)" : f.ink }}>
        {f.line}
      </FitLine>
      {f.note && (
        <FitLine style={{ ...centred, fontSize: `calc(${size * 0.62} * var(--vw) * var(--fit, 1))`, letterSpacing: "0.06em", lineHeight: 1.05, color: f.noteInk }}>
          {f.note}
        </FitLine>
      )}
    </>
  );
}

export function CardTile({ sport, court, p, today, size = BIG }: { sport: PresenceSport; court: PresenceCourt; p: Panel; today: string; size?: Size }) {
  const label = p.ids[court.courtId] ?? (court.n !== null ? String(court.n) : null);
  const tick = useTick(quarterMinuteTicker);
  const hit = cardEntry(p, label, today, tick ? clubNow(new Date(tick)).minutes : null);
  return (
    <div
      data-unbooked-court={court.courtId}
      data-card="true"
      style={{
        display: "flex", flexDirection: "column", gap: vw(size.pad * 0.85), minHeight: 0, minWidth: 0,
        borderRadius: vw(0.94), padding: `${vw(size.pad * 1.2)} ${vw(size.pad * 1.25)} ${vw(size.pad * 1.25)}`,
        border: `${vw(0.16)} solid rgba(255,255,255,0.26)`,
        background: "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)",
        boxShadow: `0 ${vh(1.39)} ${vw(2.03)} rgba(0,0,0,0.5)`,
      }}
    >
      <div style={{ height: vw(size.row), flex: "none", display: "flex", alignItems: "center", minWidth: 0 }}>
        <TileTitle text={tileTitle(sport, court)} dim size={size} />
      </div>
      <div
        className="text-cond"
        style={{
          flex: "1 1 0%", minHeight: 0, borderRadius: vw(0.47), border: `${vw(0.12)} dashed rgba(255,255,255,0.18)`,
          background: "linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.015))",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: vh(1.2),
          textAlign: "center", padding: `0 ${vw(0.6)}`, overflow: "hidden",
        }}
      >
        {hit && (
          <>
            <div style={{ fontWeight: 600, fontSize: vw(size.title * 1.53), letterSpacing: "0.10em", color: "rgba(255,255,255,0.88)", lineHeight: 1 }}>
              {hit.next ? "UP NEXT" : "BOOKED"}
            </div>
            <div style={{ fontSize: vw(size.title), letterSpacing: "0.04em", color: MUTED, lineHeight: 1.05, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", ...asWritten(hit.e.who) }}>
              {hit.e.session ? `${hit.e.who} · ${SESSION_TEXT[hit.e.session]}` : hit.e.who}
            </div>
            <CardTime e={hit.e} sport={p.sport} size={size.title} />
          </>
        )}
      </div>
    </div>
  );
}

/* ── The badminton and cricket TVs (SportBoard.tsx) ─────────────────────── */

/** The banner over every court of the sport in numeric order (the platform sends them so). */
export function UnbookedCourts({ sport, banner, courts, p, today }: { sport: PresenceSport; banner: Banner; courts: readonly PresenceCourt[]; p: Panel; today: string }) {
  return (
    <div data-unbooked-layout={sport} style={{ flex: 1, minHeight: 0, minWidth: 0, display: "flex", flexDirection: "column", gap: vw(1.09) }}>
      <UnbookedBanner sport={sport} banner={banner} courts={courts} />
      <div style={{ flex: "1 1 0%", minHeight: 0, display: "grid", gridTemplateColumns: `repeat(${Math.max(courts.length, 1)}, minmax(0, 1fr))`, gridTemplateRows: "minmax(0, 1fr)", gap: vw(1.09) }}>
        {courts.map((c) => c.display === "live"
          ? <LiveTile key={c.courtId} sport={sport} court={c} />
          : <CardTile key={c.courtId} sport={sport} court={c} p={p} today={today} />)}
      </div>
    </div>
  );
}

/* ── The thank-you face ────────────────────────────────────────────────────
   "Thank you for respecting your time slot" (owner), for the 15 s after the courts have been
   empty for 60 s. A check in a ring, then the words. `unit` is the --vw the face is drawn in:
   1 in the screen's own box, 1/SCALE inside SportBoard's 1.6x panel. */
export function ThanksFace({ unit = 1, wrap = false }: { unit?: number; wrap?: boolean }) {
  const u = (n: number) => vw(n * unit);
  return (
    <div
      data-unbooked-thanks
      style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", color: INK, gap: u(0.75), padding: `0 ${u(1.5)}` }}
    >
      <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="#6FD49B" strokeLinecap="round" strokeLinejoin="round" style={{ width: u(5.78), height: u(5.78), display: "block", marginBottom: u(0.6), filter: "drop-shadow(0 0 0.5em rgba(111,212,155,0.45))" }}>
        <circle cx="24" cy="24" r="21" strokeWidth="3" />
        <path d="M14.5 24.5l6.5 6.5 12.5-13" strokeWidth="3.6" />
      </svg>
      <div className="text-cond" style={{ fontWeight: 500, fontSize: u(7.5), lineHeight: 1, letterSpacing: "0.06em", color: EMBER, textShadow: "0 0 0.25em rgba(248,155,114,0.35)", whiteSpace: "nowrap" }}>
        {THANKS_MAIN}
      </div>
      <div style={{ fontFamily: "var(--font-body), sans-serif", fontWeight: 600, fontSize: u(4.375), lineHeight: 1.12, whiteSpace: wrap ? "normal" : "nowrap", textWrap: "balance" }}>
        {THANKS_SUB}
      </div>
    </div>
  );
}

/* ── Reception (ReceptionBoard.tsx): the affected sport's box ──────────────
   Its title row and lights chip stay; under them the banner (smaller, no box), tiles of ONLY
   the courts in the alert, and an ON NOW strip of the sport's current bookings. No COMING UP.
   The NOT BOOKED chip sits in each tile's header (design 8.3), so the box's overlay only adds
   its LIVE badge. */
export function UnbookedReceptionBody({ sport, banner, courts, p, today }: { sport: PresenceSport; banner: Banner; courts: readonly PresenceCourt[]; p: Panel; today: string }) {
  const copy = bannerCopy(sport, banner, courts);
  const hot = courts.filter((c): c is LiveCourt => c.display === "live" && c.alert);
  return (
    <div data-unbooked-layout={sport} style={{ flex: "1 1 0%", minHeight: 0, display: "flex", flexDirection: "column", paddingTop: vh(0.4) }}>
      <div data-unbooked-banner={banner} style={{ flex: "none" }}>
        <FitLine style={{ fontWeight: 500, lineHeight: 1.05, color: INK, fontSize: `calc(2.8 * var(--vw) * var(--fit, 1))`, letterSpacing: "0.005em", textTransform: "none" }}>
          {copy.main}
        </FitLine>
        <div style={{ fontFamily: "var(--font-body), sans-serif", fontWeight: 500, color: "rgba(255,255,255,0.9)", fontSize: vw(1.85), lineHeight: 1.2, marginTop: vh(0.9), textWrap: "balance" }}>
          <LineText line={copy.sub} />
        </div>
      </div>
      <div style={{ flex: "1 1 0%", minHeight: 0, display: "grid", gridTemplateColumns: `repeat(${Math.max(hot.length, 1)}, minmax(0, 1fr))`, gridTemplateRows: "minmax(0, 1fr)", gap: vw(0.9), margin: `${vh(2.2)} 0` }}>
        {hot.map((c) => <LiveTile key={c.courtId} sport={sport} court={c} size={COMPACT} short />)}
      </div>
      <OnNowStrip p={p} today={today} />
    </div>
  );
}

/** ON NOW BADMINTON 1 PRIVATE 12:30 – 2:30 PM [x][ ][ ]: the sport's current bookings, one line
 *  each (at most two), or UP NEXT when nothing is on. Nothing when neither. */
function OnNowStrip({ p, today }: { p: Panel; today: string }) {
  const now = p.now.length > 0;
  const list = (now ? p.now : p.upNext.filter((e) => e.date === today)).slice(0, 2);
  if (!list.length) return null;
  const noun = p.sport === "Cricket" ? "LANE" : "COURT";
  return (
    <div data-unbooked-onnow style={{ flex: "none", borderTop: `1px solid ${RULE_SOFT}`, paddingTop: vh(1.1), display: "flex", flexDirection: "column", gap: vh(0.8) }}>
      {list.map((e, i) => (
        <div
          key={`${e.who}-${e.from}-${e.to}`}
          className="text-cond"
          style={{ display: "flex", alignItems: "center", gap: vw(0.9), whiteSpace: "nowrap", lineHeight: 1, fontSize: vw(1.65), minWidth: 0 }}
        >
          <span style={{ color: EMBER, letterSpacing: "0.12em", flex: "none", visibility: i ? "hidden" : "visible" }}>{now ? "ON NOW" : "UP NEXT"}</span>
          <span style={{ color: INK, letterSpacing: "0.06em", flex: "none" }}>{noun}{e.courts.length > 1 ? "S" : ""} {e.courts.join(", ")}</span>
          <span style={{ color: "rgba(255,255,255,0.7)", letterSpacing: "0.06em", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, ...asWritten(e.who) }}>{e.who}</span>
          {e.nudge ? <StripFoot e={e} p={p} /> : <StripTimeAndBoxes e={e} p={p} face={{ kind: "none" }} />}
        </div>
      ))}
    </div>
  );
}

/** An ON NOW row's time and boxes while its booking counts down: the NOW area's own face
 *  (OFF COURT IN 7 MIN, OFF COURT IN 2:59, TIME UP, ENDS IN 7 MIN, MOVE TO COURT 3 AT 2:00)
 *  and the waited-for courts edged in OFF_COURT, on the header clock's second. Reception's
 *  OFF COURT nudges stay on through layout B (design 8.3). */
function StripFoot({ e, p }: { e: Entry; p: Panel }) {
  const face = useEntryFace(e, p.sport);
  return <StripTimeAndBoxes e={e} p={p} face={face} />;
}

function StripTimeAndBoxes({ e, p, face }: { e: Entry; p: Panel; face: NudgeFace }) {
  const f = footFace(e, p.sport, face, e.nudge, { scan: false });
  return (
    <>
      <span style={{ color: f.ink, letterSpacing: "0.02em", flex: "none", display: "inline-flex", alignItems: "center" }}>{f.line}</span>
      <span style={{ marginLeft: "auto", flex: "none", display: "inline-flex" }}>
        <CourtBoxes sport={p.sport} labels={p.labels} taken={e.courts} alarm={f.alarm} size="calc(1.6 * var(--vw))" />
      </span>
    </>
  );
}
