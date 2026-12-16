import { EPTCL_PATH, EPTCL_MAX_MATCHES, EPTCL_MIN_MATCHES, EPTCL_SPORT, EPTCL_TEAMS, registrationOpen } from "@/lib/eptcl";
import EptclBandDock from "./EptclBandDock";

/* "INTRODUCING · TENNIS CRICKET / EXTON PREMIER LEAGUE 2027" — the home page's band for the
   2027 league (Aniket, 2026-12-09: "create a band on extonsports.com ... make it pretty, and
   maybe some animation too - clicking takes to the eptcl page"). The whole band is one link
   to /epl (EPTCL_PATH). The sport is in the small line since 2026-12-15, when the name became
   the Exton Premier League, which does not say it; on the crest it is too small to read here.

   WHERE IT SITS, AND WHERE IT HAS SAT:
   - 9 Dec (#231): full width directly under the fixed nav, scrolling away with the page. It
     took the nav's 64px clearance, so the hero dropped its own.
   - 10 Dec (#248, Aniket: "keep that pinned to the top on the mobile"): the same, but sticky
     under the nav below md.
   - 11 Dec, now (Aniket: "unpin the bottom band with "Join our mailing list" ... Instead,
     repace that space with "Introducing TCL .." band at the bottom of the page. Keep that
     pinned. Both on the laptopn and mobile browsers."): PINNED TO THE BOTTOM OF THE SCREEN
     AT EVERY WIDTH, in the place the fixed mailing-list bar held until then (that bar,
     CtaBanner.tsx, is now an ordinary section above the footer). The wrapper, EptclBandDock,
     is position:fixed at the foot of the viewport on the bar's old layer, z-40
     (globals.css, .eptcl-band-dock). Nothing of it is at the top any more, so the hero has
     its usual 64px nav clearance back and the band never shows twice. The page reserves the
     band's measured height at its foot (.eptcl-band-room, app/page.tsx), so the footer's
     last line ends above the band; the booking / WhatsApp bubble parks above it
     (WhatsAppFab.tsx, by the dock's data-fab-park).

   As a bottom band its hairline is on its TOP edge, with a shadow cast upward (on the
   dock), and it pads its foot by the phone's bottom safe area, so it clears the iPhone home
   indicator where the browser lets the page reach that far. Below sm it is a little tighter
   than from sm up (8px of padding, not 14, and a 40px crest, not 58px, as since 10 Dec), and
   the facts line is md and up only. A SHORT screen (500px or less: a phone held sideways is
   667 to 932px wide but only 360 to 430 tall) gets the tight version at any width, with no
   facts line, by the hook classes eptcl-band-row, eptcl-band-crest and eptcl-band-facts
   (globals.css); at full size the band and the nav covered 39 to 46% of such a screen
   (review, 11 Dec). Measured 15 Dec, fonts loaded: 80.7px at 320 to 344 (the small line
   and the title take two lines each), 67px from 360 to 639 (the title two, then one), 101.5px
   from 640 to 767, 113 to 116px from 768 to about 885 (the facts line wraps), 101.5 to 102.2px
   from 900 up; sideways phones (667x375 to 932x430) 67px.

   LITERAL COLOURS, NOT TOKENS: a promo band reads the same in both themes — a navy strip with
   the ember crest — and globals.css remaps .text-white and the --color-* tokens on the light
   theme, which would turn its white type navy on navy. So colours are inline literals here.

   Motion (globals.css, .eptcl-band*): the crest's breathing glow (.eptcl-crest, as on
   /epl), and a light sweep across the band every 7 s. No arrows (Aniket, 9 Dec: "dont do any
   arrow"). All of it stops for prefers-reduced-motion.

   It shows only while registration is open (registrationOpen: until the end of 31 Dec 2026
   ET, or EPTCL_REGISTRATION=closed). The home page revalidates hourly, so it goes within the
   hour after the deadline, and with it the page's bottom reserve. */

export function eptclBandShowing(): boolean {
  return registrationOpen();
}

export default function EptclBand() {
  return (
    <EptclBandDock>
      <a
        href={EPTCL_PATH}
        className="eptcl-band group relative block overflow-hidden"
        /* paddingBottom: the safe area sits inside the navy, not as a transparent strip under it. */
        style={{ background: "#0A1019", borderTop: "1px solid rgba(248,155,114,0.45)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        /* No aria-label: the visible words are the link's name, so voice control finds it by
           whatever is on screen ("See it" on a phone, "See the league" wider). Pre-merge
           review, 9 Dec (WCAG 2.5.3, label in name). */
      >
        {/* Ember glow behind the crest, and the light sweep. */}
        <span aria-hidden className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "rgba(248,155,114,0.22)" }} />
        <span aria-hidden className="eptcl-band-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3" />

        <span className="eptcl-band-row relative mx-auto flex max-w-[1280px] items-center gap-4 sm:gap-6 px-4 sm:px-[44px] py-2 sm:py-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eptcl/epl-logo.svg" width={400} height={500} alt="" aria-hidden className="eptcl-crest eptcl-band-crest shrink-0 w-[40px] sm:w-[58px] h-auto" />

          <span className="min-w-0 flex-1">
            <span className="eptcl-band-kicker block text-mono text-[0.6rem] sm:text-[0.64rem]" style={{ color: "#F89B72" }}>
              Introducing · {EPTCL_SPORT}
            </span>
            <span className="block text-cond uppercase leading-[0.95] mt-1" style={{ color: "#FFFFFF", fontSize: "clamp(1.05rem, 2.5vw, 1.85rem)" }}>
              {/* "2027" and the WINTER tile (2026-12-10, Aniket: "add winter to the website";
                 globals.css .tcl-winter-inline) never part: on a phone they wrap together. */}
              Exton Premier League{" "}
              <span className="whitespace-nowrap">
                <span style={{ color: "#F89B72" }}>2027</span> <span className="tcl-winter-inline">Winter</span>
              </span>
            </span>
            <span className="eptcl-band-facts hidden md:block text-[0.86rem] mt-1.5" style={{ color: "rgba(221,227,234,0.8)" }}>
              {EPTCL_TEAMS} teams · {EPTCL_MIN_MATCHES}–{EPTCL_MAX_MATCHES} matches guaranteed · every match streamed live · free T-shirt for every player
            </span>
          </span>

          <span
            className="shrink-0 inline-flex items-center gap-2 text-mono text-[0.66rem] sm:text-[0.7rem] px-3.5 sm:px-5 py-2.5 sm:py-3 transition-colors"
            style={{ background: "#F89B72", color: "#0A1019" }}
          >
            <span className="hidden sm:inline">See the league</span>
            <span className="sm:hidden">See it</span>
          </span>
        </span>
      </a>
    </EptclBandDock>
  );
}
