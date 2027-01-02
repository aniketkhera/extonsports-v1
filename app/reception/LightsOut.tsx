"use client";

import { useSyncExternalStore } from "react";
import { secondTicker } from "../components/ScreenChrome";
import { useTick } from "../components/ticker";
import { useLightsOutChime } from "../components/TimeUpChime";
import { BG } from "../components/tv-palette";
import { clock, lightsOutUp, LIGHTS_OUT_LAST_MS, type LightsOut } from "../board/board-lib";
import { mmss } from "../board/extend-feed";

/* LIGHTS OFF IN 9:41 (2027-01-02, Aniket: "for the last 10 mins after the booking ends, do we put
   up something", then "yes, add it" and, of the mock-up, "this is good"). On the cricket and
   badminton TVs, in place of ON NOW / UP NEXT, for the ten minutes a hall stays lit after its last
   booking, whoever's it was. The right half keeps the codes to extend, or what is coming up.

   Red outline for eight minutes; solid red, and a second chime, for the last two. His words under
   the clock: "please vacate the courts now or extend (if we have an extend option).. use the word
   vacate". WHEN is board-lib lightsOut: only when the lights really are about to go off, so a hall
   somebody else is still using never sees it.

   Sizes are the approved mock-up's in SportBoard's box (--vw at SCALE 1.6). ⛔ No names. */

const RED = "#FF5B45";
const vw = (n: number) => `calc(${n} * var(--vw))`;

/** Is the countdown up this second? A yes/no off the header clock's ticker, so the board
 *  re-renders only when the answer changes. */
export function useLightsOutUp(out: LightsOut | null | undefined): boolean {
  return useSyncExternalStore(secondTicker.subscribe, () => lightsOutUp(out, secondTicker.get()), () => false);
}

export function LightsOutPanel({ out, sport, canExtend }: { out: LightsOut; sport: string; canExtend: boolean }) {
  const ms = useTick(secondTicker);
  useLightsOutChime(sport, out.offMs);
  const left = ms ? out.offMs - ms : 0;
  const last = left <= LIGHTS_OUT_LAST_MS;
  const ink = last ? BG : "#FFFFFF";
  const place = sport === "Cricket" ? "lanes" : "courts";
  return (
    <div
      data-lights-out={last ? "last" : "on"}
      className="text-cond"
      style={{
        flex: 1, minHeight: 0, boxSizing: "border-box", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", lineHeight: 1,
        textTransform: "none", letterSpacing: "normal", fontWeight: 600, color: ink,
        border: `${vw(0.22)} solid ${RED}`, borderRadius: vw(0.9), background: last ? RED : "rgba(255,91,69,0.13)",
      }}
    >
      <div style={{ fontSize: vw(2.3), letterSpacing: "0.06em", padding: `${vw(0.22)} ${vw(1.1)} ${vw(0.3)}`, borderRadius: vw(0.35), background: last ? BG : RED, color: last ? RED : BG }}>
        TIME UP
      </div>
      <div style={{ fontSize: vw(2.8), letterSpacing: "0.07em", marginTop: vw(0.7) }}>LIGHTS OFF IN</div>
      <div style={{ fontSize: vw(out.nextAt === undefined ? 11.4 : 10.4), lineHeight: 1.02, fontVariantNumeric: "tabular-nums", marginTop: vw(0.1), color: last ? BG : RED }}>
        {mmss(left)}
      </div>
      <div style={{ fontSize: vw(1.6), letterSpacing: "0.02em", marginTop: vw(0.35) }}>
        {`Please vacate the ${place} now${canExtend ? " or extend" : ""}`}
      </div>
      {out.nextAt !== undefined && (
        <div style={{ fontSize: vw(1.2), letterSpacing: "0.02em", marginTop: vw(0.4) }}>
          {`Next booking ${clock(out.nextAt)}${out.backOnAt === undefined ? "" : ` · lights back on at ${clock(out.backOnAt)}`}`}
        </div>
      )}
    </div>
  );
}
