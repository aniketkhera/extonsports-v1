"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import useReloadOnDeploy from "../components/useReloadOnDeploy";
import { ScreenHeader, BookingBand, BAND_GAP, BOOK_BAND, BAND_STAMP } from "../components/ScreenChrome";
import ScreenStamp from "../components/ScreenStamp";
import { BG, INK, RULE_SOFT, BOX } from "../components/tv-palette";
import { useCourtPanels, PANEL_BOX, PanelTitle, NowArea, ComingUp } from "./ReceptionBoard";
import { ExtendCell, ExtendBand } from "./ExtendPanel";
import { LightsOutPanel, useLightsOutUp } from "./LightsOut";
import BirthdayLine, { useBirthday } from "./BirthdayLine";
import { useCourtAnnouncements, useBookingEndChime } from "../components/TimeUpChime";
import { useHoldInterlude } from "../components/Interlude";
import { useTick } from "../components/ticker";
import { secondTicker } from "../components/ScreenChrome";
import { nudgeFace } from "../board/board-lib";
import { drawnOffers } from "../board/extend-feed";
import type { Panel } from "./ReceptionBoard";
import { usePresence, useReportUnbookedDrawn } from "../components/PresenceProvider";
import { useClosingUp } from "../components/ClosingScreen";
import { presenceSportOf, type DrawnSport } from "../components/presence-pure";
import { UnbookedCourts, ThanksFace } from "./UnbookedCourts";

/* ONE SPORT'S SCREEN — the badminton and cricket TVs (2026-10-28).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, adding a VIZIO by the badminton courts and a Fire TV by the cricket lanes:
   "For badminton, for now, show only the badminton schedule, for cricket, show only
   the cricket schedule. Show a mockup first for both."

   The reception board's box for that one sport, not a new design: the same title,
   ON NOW / UP NEXT and COMING UP (PanelTitle, NowArea and ComingUp in
   ReceptionBoard.tsx), the same feed and merging, the same header and booking band,
   and the OFF COURT countdown, because these sets face the players.

   WHAT ONE SPORT CHANGES IS THE ROOM. Reception gives a sport a third of the width
   and stacks COMING UP under the NOW area, so the NOW area has ~430-530px of height
   at 1080p. Here the box has the whole width, so the two sit SIDE BY SIDE and each
   gets the box's full height, and the box is drawn SCALE times larger: these are
   read from the court, not from the desk.

   SCALED BY --vw/--vh. Every size in the board's parts is calc(N * var(--vw)), so the
   box redefines --vw and --vh for everything inside it and nothing below needs to
   know. It restates BOX's own expressions (tv-palette) times SCALE rather than
   referring to the inherited value, because a custom property cannot refer to
   itself. The header and the band stay at the board's size, outside the box. */
const SCALE = 1.6;

const SCALED = {
  "--vw": `calc(${SCALE} * min(1vw, calc(1vh * 16 / 9)))`,
  "--vh": `calc(${SCALE} * min(1vh, calc(1vw * 9 / 16)))`,
} as CSSProperties;

/* Thirteen COMING UP rows, not reception's ten: beside the NOW area the list has the
   box's full height, 697px at 1080p, and a row at SCALE 1.6 is 46px, so thirteen and
   the heading come to ~645px (measured 2026-10-28). A fourteenth would be clipped.
   Two in UP NEXT, as on reception. */
const UPCOMING_COUNT = 13;
const NO_ENTRIES: never[] = [];
const NO_ENDS: readonly number[] = [];
const UP_NEXT_MAX = 2;

export type BoardSport = "Badminton" | "Cricket";

/* The rule moves from above the list to beside it. */
const COMING_UP_STYLE: CSSProperties = {
  borderTop: "none", borderLeft: `1px solid ${RULE_SOFT}`, paddingTop: 0, paddingLeft: "calc(1.2 * var(--vw))", minHeight: 0, overflow: "hidden",
};

/* `extend` (2026-11-03): the offers to extend a booking that is ending, drawn in the
   COMING UP cell (ExtendPanel.tsx; orangish-app docs/court-extend.md §10). ONLY
   RENDER["badminton-board"] in TvScreen.tsx passes it — the badminton TV is the one the
   platform opts in (board_screens.extend_offers_sport_id), and the one whose speaker is
   being tested. Without it this screen does not read the feed's `extend` at all, so the
   cricket TV draws exactly what it did, whatever a payload carries. And the offers ride
   the KEYED feed only: unkeyed, this page shows today's board and no code.

   `music` (2026-11-13): the band's code takes turns between the booking page and the
   Main Door speaker's open page (app/board/band-face.ts). ONLY RENDER["badminton-board"]
   passes it, and it works only with `extend`, because the turn-taking lives in
   ExtendBand beside the panel test that hides every band code. It needs no feed, so it
   runs keyed or not. */
export default function SportBoard({ sport, extend = false, music = false, birthday = false }: { sport: BoardSport; extend?: boolean; music?: boolean; birthday?: boolean }) {
  useReloadOnDeploy();
  /* `birthday` (2026-11-13, one evening): BirthdayLine.tsx. Only RENDER["cricket-board"] passes it. */
  const greet = useBirthday(birthday);
  /* No heartbeat here: TvScreen.tsx beats once per page, named by the TV. */
  const { panels, today, stale } = useCourtPanels({ upcoming: UPCOMING_COUNT, upNextMax: UP_NEXT_MAX, nudges: true, extend });
  const p = panels.find((x) => x.sport === sport);
  /* The spoken announcements (2026-11-16, TimeUpChime.tsx): silent unless this TV's
     tv-screens.ts entry lists the sport in `announce`. */
  useCourtAnnouncements(sport, p?.now ?? NO_ENTRIES, p?.upNext ?? NO_ENTRIES, p?.upcoming ?? NO_ENTRIES);
  /* Every booking rings at its end, PBA's and CCCA's included (2027-01-02). */
  useBookingEndChime(sport, p?.bookingEnds ?? NO_ENDS);

  /* THE UNBOOKED-COURT TAKEOVER (2026-12-12; presence-pure.ts, UnbookedCourts.tsx). Aniket:
     the whole screen between the header and the band, for any court of this sport played
     with no booking: the banner and every court in numeric order, booked ones as their
     booking, the rest live. Then the thank-you face. Only for this TV with its key, or the
     owner's viewer token; `presence` is null for everyone else and this board is unchanged.
     AN EXTEND OFFER ON SCREEN WINS (C7.4): while one is drawn the normal board stays, with the
     offer, and the hand-off waits (useReportUnbookedDrawn says so). The header, the band, the
     chime and the announcements are this component's and stay up throughout. THE CLOSING
     SCREEN WINS TOO (2026-12-15), the same way: it lies over this board, and the box shell
     would draw its live tiles on top of it. */
  const presence = usePresence();
  const key = presenceSportOf(sport);
  const asked: DrawnSport = (key && presence?.sports[key]) || NORMAL_VIEW;
  const offerUp = useOfferUp(p, stale);
  const closing = useClosingUp();
  /* THE LAST TEN MINUTES OF LIGHT WIN AS WELL (2027-01-02, LightsOut.tsx): TIME UP and the
     countdown in place of ON NOW, on every booking, until the lights go off. */
  const dark = useLightsOutUp(p?.lightsOut);
  const draw: DrawnSport = p && asked.view !== "normal" && !offerUp && !dark && !closing ? asked : NORMAL_VIEW;
  /* While it counts, its clock replaces the title's chip, and what was UP NEXT heads the list. */
  const side: Panel | undefined = p && dark ? { ...p, light: null, upNext: NO_ENTRIES, upcoming: [...p.upNext, ...p.upcoming] } : p;
  useReportUnbookedDrawn(draw.view === "layout_b");

  return (
    <div style={{ position: "absolute", inset: 0, background: BG }}>
    <div
      style={{
        ...BOX,
        position: "absolute", background: BG, color: INK,
        width: "calc(100 * var(--vw))", height: "calc(100 * var(--vh))",
        left: "calc(50% - 50 * var(--vw))", top: "calc(50% - 50 * var(--vh))",
        display: "flex", flexDirection: "column", padding: `calc(2.7 * var(--vh)) calc(2.2 * var(--vw)) calc(${BAND_GAP} + ${BOOK_BAND})`,
        overflow: "hidden",
      }}
    >
      <ScreenHeader stale={stale} />
      <HoldInterlude p={p} stale={stale} drawn={draw.view !== "normal" || dark} />

      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        {p && key && draw.view === "layout_b" && (
          <UnbookedCourts sport={key} banner={draw.banner} courts={draw.courts} p={p} today={today} />
        )}
        {p && draw.view === "thank_you" && (
          /* The box keeps its title row and lights chip; the face is drawn in the box's
             unscaled units (1 / SCALE of its --vw), as the approved mock-up. */
          <div style={{ ...PANEL_BOX, ...SCALED, flex: 1, minHeight: 0 }}>
            <PanelTitle p={p} />
            <ThanksFace unit={1 / SCALE} />
          </div>
        )}
        {p && side && draw.view === "normal" && (
          <div style={{ ...PANEL_BOX, ...SCALED, flex: 1, minHeight: 0 }}>
            {greet
              ? <div style={{ position: "relative" }}><PanelTitle p={side} /><BirthdayLine /></div>
              : <PanelTitle p={side} />}
            <div
              style={{
                flex: 1, minHeight: 0, display: "grid",
                /* Even halves, 862px each at 1080p. The NOW column's widest row is CCCA's
                   lockup with its JUNIOR COACHING tag, 798px (measured 2026-10-28): at
                   0.85 : 1 the column was 792px and CCCA's name broke onto a third line.
                   Next widest: the boxes plus "COURTS 1, 2 · NEXT GROUP AT 7:30 PM",
                   754px, and "OFF COURT IN 10 MIN", 730px. The list takes what is left,
                   so its holders are what truncate. */
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gridTemplateRows: "minmax(0, 1fr)",
                gap: "calc(1.2 * var(--vw))",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
                {dark && p.lightsOut
                  ? <LightsOutPanel out={p.lightsOut} sport={p.sport} canExtend={offerUp} />
                  : <NowArea p={p} today={today} />}
              </div>
              {extend
                ? <ExtendCell p={side} today={today} stale={stale} style={COMING_UP_STYLE} />
                : <ComingUp p={side} today={today} style={COMING_UP_STYLE} />}
            </div>
          </div>
        )}
      </div>

      {extend
        ? <ExtendBand p={p} stale={stale} stamp={<ScreenStamp style={BAND_STAMP} />} music={music} pin={draw.view === "layout_b"} />
        : <BookingBand stamp={<ScreenStamp style={BAND_STAMP} />} />}
    </div>
    </div>
  );
}

/* The TV's interlude slide (Interlude.tsx, 2026-12-08) stays off this board while a player
   must read it: an OFF COURT countdown or TIME UP on any booking, or the codes to extend
   one. Decided on the header clock's second, as ExtendBand and the countdown are, in a
   component of its own that draws nothing, so the board itself is not re-rendered every
   second. On a TV without a slide it does nothing. */
function HoldInterlude({ p, stale, drawn }: { p: Panel | undefined; stale: boolean; drawn: boolean }) {
  const ms = useTick(secondTicker);
  const counting = !!p && !!ms && [...p.now, ...p.upNext].some((e) => e.nudge && nudgeFace(e.nudge.kind, e.nudge.endMs - ms).kind !== "none");
  const offering = !!(p?.extend && ms && drawnOffers(p.extend.view, ms, stale).length);
  /* `drawn` (2026-12-12): the unbooked takeover or its thank-you face is up. The one setter
     (Interlude.tsx): ORed in here, never a second caller. */
  useHoldInterlude(counting || offering || drawn);
  return null;
}

const NORMAL_VIEW: DrawnSport = { view: "normal" };

/* Is an extend offer drawn this second? The same predicate as HoldInterlude and ExtendCell
   (drawnOffers), read off the header clock's ticker as a yes/no, so the board re-renders only
   when the answer changes, never every second. */
function useOfferUp(p: Panel | undefined, stale: boolean): boolean {
  const view = p?.extend?.view;
  return useSyncExternalStore(
    secondTicker.subscribe,
    () => {
      const ms = secondTicker.get();
      return !!(view && ms && drawnOffers(view, ms, stale).length);
    },
    () => false,
  );
}
