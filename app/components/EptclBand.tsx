import { EPTCL_PATH, EPTCL_MAX_MATCHES, EPTCL_MIN_MATCHES, EPTCL_TEAMS, registrationOpen } from "@/lib/eptcl";
import EptclBandDock from "./EptclBandDock";

/* "INTRODUCING EXTON PREMIER TENNIS CRICKET LEAGUE" — the home page's band for the 2027
   league (Aniket, 2026-12-09: "create a band on extonsports.com ... make it pretty, and maybe
   some animation too - clicking takes to the eptcl page").

   Directly under the fixed nav, full width; the whole band is one link to /eptcl. It takes
   the nav's 64px clearance itself (the wrapper's margin, .eptcl-band-dock), so the home page
   renders <Hero clearNav={false} /> while it is up (app/page.tsx).

   PINNED ON PHONES (2026-12-10, Aniket: "keep that pinned to the top on the mobile"): below
   md the wrapper, EptclBandDock, is sticky right under the nav, and anchor jumps land below
   it; globals.css, .eptcl-band-dock. Since it now holds the top of a phone screen for good,
   it is a little tighter there (below sm: 8px of padding, not 12, and a 40px crest, not
   46px): 82.5 to 67px tall at 390, 89.75 to 81.75px at 320 and 360. From sm up it is
   exactly as it was.

   LITERAL COLOURS, NOT TOKENS: a promo band reads the same in both themes — a navy strip with
   the ember crest — and globals.css remaps .text-white and the --color-* tokens on the light
   theme, which would turn its white type navy on navy. So colours are inline literals here.

   Motion (globals.css, .eptcl-band*): the crest's breathing glow (.eptcl-crest, as on
   /eptcl), and a light sweep across the band every 7 s. No arrows (Aniket, 9 Dec: "dont do any arrow"). All of it
   stops for prefers-reduced-motion.

   It shows only while registration is open (registrationOpen: until the end of 31 Dec 2026
   ET, or EPTCL_REGISTRATION=closed). The home page revalidates hourly, so it goes within the
   hour after the deadline. */

export function eptclBandShowing(): boolean {
  return registrationOpen();
}

export default function EptclBand() {
  return (
    <EptclBandDock>
      <a
        href={EPTCL_PATH}
        className="eptcl-band group relative block overflow-hidden"
        style={{ background: "#0A1019", borderBottom: "1px solid rgba(248,155,114,0.45)" }}
        /* No aria-label: the visible words are the link's name, so voice control finds it by
           whatever is on screen ("See it" on a phone, "See the league" wider). Pre-merge
           review, 9 Dec (WCAG 2.5.3, label in name). */
      >
        {/* Ember glow behind the crest, and the light sweep. */}
        <span aria-hidden className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full blur-3xl" style={{ background: "rgba(248,155,114,0.22)" }} />
        <span aria-hidden className="eptcl-band-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3" />

        <span className="relative mx-auto flex max-w-[1280px] items-center gap-4 sm:gap-6 px-4 sm:px-[44px] py-2 sm:py-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eptcl/eptcl-logo.svg" width={400} height={500} alt="" aria-hidden className="eptcl-crest shrink-0 w-[40px] sm:w-[58px] h-auto" />

          <span className="min-w-0 flex-1">
            <span className="eptcl-band-kicker block text-mono text-[0.6rem] sm:text-[0.64rem]" style={{ color: "#F89B72", letterSpacing: "0.32em" }}>
              Introducing
            </span>
            <span className="block text-cond uppercase leading-[0.95] mt-1" style={{ color: "#FFFFFF", fontSize: "clamp(1.05rem, 2.5vw, 1.85rem)" }}>
              {/* "2027" and the WINTER tile (2026-12-10, Aniket: "add winter to the website";
                 globals.css .tcl-winter-inline) never part: on a phone they wrap together. */}
              Exton Premier Tennis Cricket League{" "}
              <span className="whitespace-nowrap">
                <span style={{ color: "#F89B72" }}>2027</span> <span className="tcl-winter-inline">Winter</span>
              </span>
            </span>
            <span className="hidden md:block text-[0.86rem] mt-1.5" style={{ color: "rgba(221,227,234,0.8)" }}>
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
