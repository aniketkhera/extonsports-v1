"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import s from "./interlude.module.css";

/* A SLIDE THAT TAKES ITS TURN OVER A TV'S OWN SCREEN (2026-12-08).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, on the badminton open-play flyer: "put them up on the badminton and outside
   TVs as new slides - 10 seconds per slide". Neither set rotated slides: the badminton
   TV shows its sport board and the exit-door TV the players' message. So the slide is
   laid OVER whatever the set shows, and the screen under it keeps running: the clock, the
   feed, the chime and the spoken announcements carry on, and the board is current the
   moment the slide fades. Then (same day, Aniket: "Make it 10 seconds for each, all 3
   TVs, badminton, outside and vestibule") it takes turns evenly: 10 s the slide, 10 s
   the TV's own screen. Until then it was the last 10 s of every minute.

   CSS ONLY, like the players' message round (our-club.module.css): one 20 s keyframe on
   opacity, so a stalled script cannot leave the slide stuck over the board, and the weak
   VIZIO browsers animate nothing but opacity. The clock starts when the page loads.

   HELD (useHoldInterlude): a screen can keep the slide away while it shows something a
   player must not miss. The badminton board does, while an OFF COURT countdown or TIME UP
   shows, and while its codes to extend a booking are up (SportBoard.tsx). Held, the slide
   is hidden but its clock keeps time, so it comes back on the turn it would have.

   Which TV shows which slide is that TV's `interlude:` line in tv-screens.ts. */

/* Two contexts: the setter never changes, so a screen that holds the slide is not
   re-rendered when the hold flips; only the slide reads `held`. */
const SetHeldContext = createContext<(held: boolean) => void>(() => {});
const HeldContext = createContext(false);

/** Around a TV's whole page (TvScreen.tsx): carries the hold from the screen to its slide. */
export function InterludeProvider({ children }: { children: ReactNode }) {
  const [held, setHeld] = useState(false);
  return (
    <SetHeldContext.Provider value={setHeld}>
      <HeldContext.Provider value={held}>{children}</HeldContext.Provider>
    </SetHeldContext.Provider>
  );
}

/** The slides' turns, laid over everything before them on the page.
 *
 *  ONE SLIDE: 10 s the TV's own screen, 10 s the slide (a 20 s round), as since 2026-12-08.
 *  TWO SLIDES (2026-12-09, the EPTCL slide beside open play — Aniket: "same 10 sec
 *  rotation"): each keeps its 10 s and the screen keeps its 10 s between them, so the round
 *  is 40 s — screen, first slide, screen, second slide. Still CSS only: one 40 s keyframe,
 *  the second slide running it 20 s behind the first (a negative delay, so it is in step from
 *  the first frame). More than two would need a keyframe of its own; tv-screens.ts allows two. */
export function InterludeSlide({ slides }: { slides: readonly ReactNode[] }) {
  const held = useContext(HeldContext);
  const two = slides.length > 1;
  return (
    <div className={held ? `${s.frame} ${s.held}` : s.frame}>
      {slides.slice(0, 2).map((slide, i) => (
        <div key={i} className={two ? s.turn2 : s.turn} style={two && i === 1 ? { animationDelay: "-20s" } : undefined}>
          {slide}
        </div>
      ))}
    </div>
  );
}

/** Keeps the TV's interlude slide off the screen while `held` is true. A no-op on a TV
 *  without one. */
export function useHoldInterlude(held: boolean) {
  const setHeld = useContext(SetHeldContext);
  useEffect(() => {
    setHeld(held);
  }, [held, setHeld]);
  useEffect(() => () => setHeld(false), [setHeld]);
}
