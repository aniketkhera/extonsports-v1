"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { WHATSAPP_CHANNEL_URL, WhatsAppIcon } from "./WhatsAppButton";
import { BOOK_COURT_URL } from "../../lib/booking";
import { bookingOpensLabel } from "../../lib/opening";

// Floating bubble (booking on phones, WhatsApp on desktop; see below), rendered site-wide
// from SiteChrome. It parks 16px above whatever is pinned to the foot of the screen on pages
// that have one, and drops to the normal bottom-right corner, 24px up, on pages that don't
// (e.g. /privacy, /terms).
//
// What is pinned there is marked data-fab-park: since 2026-12-11 that is the home page's league
// band (EptclBandDock.tsx), fixed to the foot of the screen at every width. Until that day it
// was the mailing-list bar, found by id="waitlist"; the sign-up is now an ordinary section
// that keeps the id for its #waitlist links, so the id must not move the bubble any more.
//
// Recomputed when the route changes (the bubble outlives a client-side navigation and the
// dock does not), on resize, and whenever the dock's own height changes (its title re-wraps
// when the webfont arrives or the text is enlarged). Scrolling no longer changes anything:
// the old bar folded on scroll, the band does not.
export default function WhatsAppFab() {
  const pathname = usePathname();
  const [bottom, setBottom] = useState(24);

  useEffect(() => {
    // The dock is position:fixed, so offsetParent is always null and can't be a visibility
    // check; its presence is the signal, and offsetHeight is still its live height.
    const dock = document.querySelector<HTMLElement>("[data-fab-park]");
    const compute = () => {
      const next = dock?.isConnected ? dock.offsetHeight + 16 : 24;
      setBottom((prev) => (prev === next ? prev : next));
    };
    compute();
    window.addEventListener("resize", compute);
    const ro = dock ? new ResizeObserver(compute) : null;
    if (dock) ro?.observe(dock);
    return () => {
      window.removeEventListener("resize", compute);
      ro?.disconnect();
    };
  }, [pathname]);

  /* ⚠️ ON A PHONE THIS BUBBLE IS NOW BOOKING, NOT WHATSAPP (2026-10-02).
     The bubble is the only persistent control a phone has, and booking is the
     action the club is paid for; the channel is still linked from the contact
     block in About.tsx, so only the shortcut is lost. Desktop keeps WhatsApp
     because it gained its own booking CTA in the nav instead.

     Swapped by CSS breakpoint, not a JS media query: both render and one is
     hidden, so there is no hydration flash of the wrong bubble. */
  const opensLabel = bookingOpensLabel();
  const shared = "fixed right-4 md:right-6 z-50 flex items-center justify-center hover:scale-105 transition-[transform,background-color,bottom] duration-200";
  /* ⚠️ boxShadow is NOT in here for the booking bubble — see .fab-glow in
     globals.css. An inline box-shadow would beat the class and kill the
     animation. WhatsApp keeps its flat shadow inline. */
  const box = { bottom } as const;

  return (
    <>
      <a
        href={BOOK_COURT_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={opensLabel ? `Court booking opens ${opensLabel}` : "Book a court or lane at Exton Sports Center"}
        className={`${shared} fab-glow md:hidden rounded-full bg-[var(--color-green)] hover:bg-[var(--color-green-hi)] text-[#0A1019] text-mono text-center leading-[1.15] px-1`}
        /* 2026-10-14 — Aniket: "make it glowing green - and make it 20% larger".
           68 → 82px and 0.5 → 0.6rem, so the three lines keep their proportions.
           Dark type on the logo green, not white: ~7.6:1 against ~2.6:1. */
        style={{ ...box, width: 82, height: 82, fontSize: "0.6rem" }}
      >
        {opensLabel ? <span>Opens<br />{opensLabel}</span> : <span>Book a<br />court or<br />lane</span>}
      </a>

      <a
        href={WHATSAPP_CHANNEL_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Follow Exton Sports Center on WhatsApp"
        className={`${shared} hidden md:flex rounded-full bg-[#25D366] hover:bg-[#20BD5C] text-white`}
        style={{ ...box, width: 56, height: 56, boxShadow: "var(--fab-shadow)" }}
      >
        <WhatsAppIcon className="w-7 h-7" />
      </a>
    </>
  );
}
