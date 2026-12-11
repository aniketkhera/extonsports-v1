import { BetweenBands } from "../components/ScreenChrome";
import UntilDeadline from "../eptcl/UntilDeadline";
import s from "./birthday-slide.module.css";

/* A BIRTHDAY GREETING AS A TV SLIDE, for one evening (2026-12-11).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, 18:38 on the day: "on the cricket tv and the outside tv at exton, put up a slide -
   'HAPPY BIRTHDAY Kevin Roser'". The 13 Nov greeting (reception/BirthdayLine.tsx) was a line
   in the cricket board's title row; this one is a slide of its own, in the TVs' rotation
   (Interlude.tsx), drawn between the screen's bands like the others (BetweenBands), in the
   13 Nov greeting's gold, boxed and glowing.

   IT COMES DOWN BY ITSELF at midnight tonight, as the 13 Nov one did ("Take it off at
   midnight today"): UntilDeadline hides it on the SCREEN's own clock, checked every 30 s, so
   midnight needs no deploy and no reload, and TvScreen.tsx leaves it out of any build made
   after BIRTHDAY_SLIDE.endsAt. The code itself comes out in a follow-up commit.

   Opacity is the only thing that moves (the glow layer, birthday-slide.module.css): the
   VIZIO and Fire TV browsers composite it without repainting. */

export const BIRTHDAY_SLIDE = {
  name: "Kevin Roser",
  /** Midnight EST, the start of Sat 12 Dec 2026 (EST is UTC-5). */
  endsAt: "2026-12-12T05:00:00Z",
} as const;

export const BIRTHDAY_SLIDE_ENDS_MS = Date.parse(BIRTHDAY_SLIDE.endsAt);

/** Whether the greeting is still up at `nowMs`. */
export function birthdaySlideOn(nowMs: number): boolean {
  return Number.isFinite(nowMs) && nowMs < BIRTHDAY_SLIDE_ENDS_MS;
}

const BALL = "/reception/cricket-ball.svg";

export default function BirthdaySlide() {
  return (
    <UntilDeadline until={BIRTHDAY_SLIDE_ENDS_MS}>
      <BetweenBands>
        <div className={s.glow} aria-hidden />
        <div className={s.confetti} aria-hidden>
          {CONFETTI.map(([x, y, c, r], i) => (
            <span key={i} style={{ left: `${x}%`, top: `${y}%`, background: c, transform: `rotate(${r}deg)` }} />
          ))}
        </div>
        <main className={s.body} aria-label={`Happy birthday, ${BIRTHDAY_SLIDE.name}`}>
          <div className={s.box}>
            <div className={s.happy}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG on a TV page */}
              <img className={s.ball} src={BALL} alt="" aria-hidden />
              <span>Happy Birthday</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img className={s.ball} src={BALL} alt="" aria-hidden />
            </div>
            <div className={s.name}>{BIRTHDAY_SLIDE.name}</div>
          </div>
          <p className={s.from}>From all of us at Exton Sports</p>
        </main>
      </BetweenBands>
    </UntilDeadline>
  );
}

/* Still confetti round the edges: [left %, top %, colour, rotation]. Fixed, not random, so the
   server's HTML and the TV's first paint agree, and nothing but the glow moves. */
const CONFETTI: readonly (readonly [number, number, string, number])[] = [
  [4, 10, "#FFC94A", 20], [9, 34, "#F89B72", -30], [3, 62, "#D4E33A", 45], [8, 86, "#FFFFFF", -15],
  [15, 16, "#7FD3FF", 60], [14, 74, "#FFC94A", -50], [21, 92, "#F89B72", 10], [24, 6, "#D4E33A", -20],
  [96, 12, "#F89B72", -25], [91, 36, "#FFC94A", 35], [97, 60, "#7FD3FF", -40], [92, 84, "#D4E33A", 15],
  [85, 18, "#FFFFFF", 50], [86, 72, "#F89B72", -10], [79, 92, "#FFC94A", 30], [76, 5, "#7FD3FF", -55],
];
