import type { ReactNode } from "react";
import ReceptionBoard from "../reception/ReceptionBoard";
import ExitScreen from "../exit/ExitScreen";
import VestibuleScreen from "../vestibule/VestibuleScreen";
import OurClubScreen from "../our-club/OurClubScreen";
import OutsideSlide from "../outside/OutsideSlide";
import SportBoard from "../reception/SportBoard";
import OpenPlaySlide from "../open-play/OpenPlaySlide";
import EptclSlide from "../eptcl/EptclSlide";
import { registrationOpen } from "@/lib/eptcl";
import { InterludeProvider, InterludeSlide } from "./Interlude";
import ScreenHeartbeat from "./ScreenHeartbeat";
import SilkFullscreen from "./SilkFullscreen";
import ReplayHandoff from "./ReplayHandoff";
import UnbookedHandoff from "./UnbookedHandoff";
import { PresenceProvider } from "./PresenceProvider";
import ClosingScreen, { ClosingProvider } from "./ClosingScreen";
import { presencePageOf } from "./presence-pure";
import { ChimeSportsProvider, ChimeTest } from "./TimeUpChime";
import { tvScreen, type TvContent, type TvEntry, type TvId, type TvInterlude } from "./tv-screens";

/* One TV's page: whatever its entry in tv-screens.ts says it shows (2026-10-20).
   ──────────────────────────────────────────────────────────────────────────
   A server component that adds nothing to the DOM. It returns the content's own
   component exactly as that content's page renders it, so /outside draws the same
   pixels as /exit, and /reception's board would draw the same on any TV given
   "court-board". (From 2026-10-21 /vestibule shows "board-and-promos",
   VestibuleScreen, which has no page of its own.) This was measured
   when these routes went in, at 1920x1080 (with JS on, and the first paint with
   JS off), 1366x768 and 390x844. The pages matched, apart from one or two
   antialiased edge pixels that also differ between two runs of unchanged code.
   The production HTML matched too, apart from the <title>.

   Every TV route imports every content component. That is the price of switching a
   TV with one line in tv-screens.ts. The content that is not shown changes nothing
   on screen: its CSS module is scoped, and a production build already ships the
   same two stylesheets to every page. It does cost JS. Measured in production
   builds on 2026-10-20, each TV page loads 608 KB of JS (193 KB gzipped). That is
   8 KB more than /reception loaded before (2.5 KB gzipped), and 35 KB more than
   /exit (12 KB gzipped), because /outside carries the court board as well. A TV
   loads it once per launch.

   Each renderer gets the TV's entry, typed TvEntry so that tv.id is the TvId union
   and not a string. Nothing reads it yet. It is there for a prop that must differ
   per TV.

   THE HEARTBEAT IS HERE, ONCE (2026-10-20): <ScreenHeartbeat page={tv.id} /> next
   to the content, a client component that draws nothing, and no content component
   calls the hook itself. So every TV route beats under its own name whatever it
   shows (/vestibule as "vestibule", /outside as "outside" while it shows the
   Starter Pack), and a promo swapped in by one `shows:` line cannot leave a keyed
   TV silent. A silent keyed TV is relaunched by tv-keeper's watchdog and may then
   be power-cycled. A hook inside each content component instead would make
   /vestibule beat as "reception" and /outside as "exit". tv.id is typed TvId and
   the prop ScreenPage, so a TV missing from the platform's page list
   (screen-pure.ts SCREEN_PAGES) fails tsc here. Keyed screens only; without a key
   it sends nothing and the page is exactly what it was.

   <SilkFullscreen /> (2026-10-29) is the same kind of component: it draws nothing,
   and does nothing outside Amazon Silk, where it turns an OK press into full
   screen. See that file. */

/** A TV's chime list (tv-screens.ts `chime`), or none. */
function chimeOf(tv: TvEntry): readonly string[] {
  return "chime" in tv && Array.isArray(tv.chime) ? tv.chime : [];
}

/** A TV's announcement list (tv-screens.ts `announce`, 2026-11-16), or none. */
function announceOf(tv: TvEntry): readonly string[] {
  return "announce" in tv && Array.isArray(tv.announce) ? tv.announce : [];
}

/** A TV's interlude slides (tv-screens.ts `interlude`, 2026-12-08): one, two (they take
 *  turns, 2026-12-09) or none. The league's slide only while its registration is open
 *  (2026-12-09, Aniket: "yes, hide it after Dec 31"): decided when the page is built, so
 *  EPTCL_REGISTRATION=closed and a deploy take it off every TV (they reload on a deploy);
 *  EptclSlide hides itself on the screen's clock at the deadline in between. */
function interludesOf(tv: TvEntry): readonly TvInterlude[] {
  if (!("interlude" in tv) || !tv.interlude) return [];
  const all: readonly TvInterlude[] = typeof tv.interlude === "string" ? [tv.interlude] : tv.interlude;
  return all.filter((k) => k !== "eptcl" || registrationOpen());
}

const INTERLUDE: Record<TvInterlude, () => ReactNode> = {
  "badminton-open-play": () => <OpenPlaySlide />,
  /* The 2027 cricket league (2026-12-09): app/eptcl/EptclSlide.tsx. */
  eptcl: () => <EptclSlide />,
};

function INTERLUDE_SLIDE({ k }: { k: TvInterlude }) {
  return <>{INTERLUDE[k]()}</>;
}

const RENDER: Record<TvContent, (tv: TvEntry) => ReactNode> = {
  "court-board": () => <ReceptionBoard />,
  "starter-pack": () => <ExitScreen />,
  "board-and-promos": () => <VestibuleScreen />,
  /* `extend`: the offers to extend a booking (2026-11-03, SportBoard.tsx). The badminton
     TV first; the cricket TV too since 2026-11-15 (Aniket: "TV and email", both sports).
     It draws only what the keyed feed carries, so it shows nothing until its screen is
     opted in for cricket (orangish-app scripts/provision-board-screen.mjs --extend-sport).
     No announcement on cricket: that waits for its own audio test.
     `music`: and alone has its band's code take turns with the Main Door speaker
     page's (2026-11-13, app/board/band-face.ts). */
  "badminton-board": () => <SportBoard sport="Badminton" extend music />,
  /* `birthday`: "Happy Birthday Avyukth Tharun" until midnight 13 Nov (BirthdayLine.tsx). */
  "cricket-board": () => <SportBoard sport="Cricket" extend birthday />,
  "our-club": () => <OurClubScreen />,
  "outside-slide": () => <OutsideSlide registration={registrationOpen()} />,
};

export default function TvScreen({ id }: { id: TvId }) {
  const tv = tvScreen(id);
  const slides = interludesOf(tv);
  /* The unbooked-court takeover (2026-12-12, presence-pure.ts): the reception, badminton and
     cricket sets ask the platform what to draw, with their board key; every other set, and
     every unkeyed page, asks nothing. By TV, like the replay hand-off. */
  const presence = presencePageOf(tv.id);
  /* `chime` (2026-11-15): the sports whose TIME UP rings a chime on THIS set — its
     tv-screens.ts entry, provided around the whole page so whichever board it shows reads
     it (TimeUpChime.tsx). By TV, not by content, so a board moved to another set never
     brings the sound with it. ?chimetest=1 is the sound check; nothing without it. */
  return (
    <ChimeSportsProvider sports={chimeOf(tv)} announce={announceOf(tv)}>
      <ChimeTest />
      {/* 2026-12-15: around the last booking of the day every TV asks the last ones out to lock
          up, with the lockbox code where the platform allows it (ClosingScreen.tsx). The provider
          asks, with the TV's board key only; the screen is laid over the content below. */}
      <ClosingProvider tv={tv.id}>
      <InterludeProvider>
      <PresenceProvider page={presence}>
      <SilkFullscreen />
      {/* 2026-11-04: these two sets go to the N95's court-replay screen during their sport's
          junior academy (ReplayHandoff.tsx). By TV, not by `shows:`, because it is the set in
          front of those courts that matters, whatever its board shows the rest of the day. */}
      {(tv.id === "badminton" || tv.id === "cricket") && <ReplayHandoff sport={tv.id} />}
      {/* 2026-12-12: and to the N95's unbooked shell while the board draws layout B for
          courts nobody booked (UnbookedHandoff.tsx; keyed TVs at top level only). */}
      {presence && <UnbookedHandoff page={presence} />}
      <ScreenHeartbeat page={tv.id} />
      {RENDER[tv.shows](tv)}
      {/* 2026-12-08: a slide over the content in turns with it, 10 s each (Interlude.tsx),
          held off while the content asks (useHoldInterlude). Two slides take turns with it
          (2026-12-09). No DOM without one. */}
      {slides.length > 0 && <InterludeSlide slides={slides.map((k) => <INTERLUDE_SLIDE key={k} k={k} />)} />}
      <ClosingScreen />
      </PresenceProvider>
      </InterludeProvider>
      </ClosingProvider>
    </ChimeSportsProvider>
  );
}
