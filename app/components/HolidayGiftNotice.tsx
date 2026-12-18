import { HOLIDAY_GIFT_CTA, HOLIDAY_GIFT_HREF, HOLIDAY_GIFT_TEXT } from "@/lib/holiday-promo";

/* The holiday gift notice, 2026-12-17 (lib/holiday-promo.ts says why and when): one slim strip
   under the fixed nav, the whole strip a link to the buy page with the gift tick on and
   HOLIDAY5 filled in, 18 Dec through 3 Jan (the promotion; the gift option itself stays for good). It does not displace the league's band, which stays pinned to the foot
   of the screen (EptclBand.tsx).

   It takes the nav's 64px clearance, so the hero drops its own while it shows (app/page.tsx
   passes Hero clearNav={false}) — the arrangement the league band had under the nav from 9 to
   11 Dec.

   PINNED UNDER THE NAV, AT EVERY WIDTH (18 Dec, Aniket: "Freeze the give gift bar at the top
   on phones and laptops"): position:sticky at top:64px, z-40 (under the nav's z-50, over the
   page). Sticky, not fixed, so it keeps its place in the flow and nothing below has to make
   room for it; it works because the page's overflow wrapper is overflow-x:clip (globals.css
   .page-clip-x). While it shows, globals.css (.holiday-gift-notice) adds its height to
   scroll-padding-top, so the nav's /#sports and /#about jumps land below it, not behind it.

   Literal colours, not tokens, for the band's reason: a promo strip reads the same in both
   themes (globals.css remaps .text-white and the --color-* tokens under the light theme). A
   server component: no script, and the date is decided where the page is rendered. */
export default function HolidayGiftNotice() {
  return (
    <aside aria-label="Holiday offer" className="holiday-gift-notice" style={{ marginTop: 64, position: "sticky", top: 64, zIndex: 40 }}>
      <a
        href={HOLIDAY_GIFT_HREF}
        className="block"
        style={{ background: "#0A1019", borderBottom: "1px solid rgba(248,155,114,0.45)" }}
      >
        <span className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 sm:gap-6 px-4 sm:px-[44px] py-2.5">
          <span className="min-w-0 text-[0.9rem] sm:text-[1rem] leading-snug" style={{ color: "#FFFFFF" }}>
            {HOLIDAY_GIFT_TEXT}
          </span>
          <span
            className="shrink-0 text-mono text-[0.64rem] sm:text-[0.7rem] px-3 sm:px-4 py-2"
            style={{ background: "#F89B72", color: "#0A1019" }}
          >
            {HOLIDAY_GIFT_CTA}
          </span>
        </span>
      </a>
    </aside>
  );
}
