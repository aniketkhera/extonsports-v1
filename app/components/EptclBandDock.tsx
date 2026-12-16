"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* The league band's wrapper (EptclBand.tsx). Since 2026-12-11 the band is pinned to the
   bottom of the screen at every width (globals.css, .eptcl-band-dock), and this is the
   fixed element. Three jobs:

   - It is an <aside aria-label="Announcement">: the band sits outside <main>, after the
     footer in the page's order (app/page.tsx says why), and should still be in a landmark.
   - It carries data-fab-park, the marker WhatsAppFab.tsx looks for to park the bubble just
     above it. (Until 11 Dec the bubble keyed on id="waitlist", the fixed mailing-list bar;
     that id now belongs to an ordinary section, which must not move the bubble.)
   - It publishes the band's real height as --eptcl-band-h on <html>. The home page's bottom
     reserve (.eptcl-band-room) and the bottom scroll-padding use it, so the footer's last
     line and anything scrolled into view stop above the band. Measured, not assumed: the
     title wraps to two lines at 390, the small line over it too at 320, and more with larger text.
     Removed again if the band goes (registration closes, or a client-side navigation). */
export default function EptclBandDock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    // Rounded UP: a reserve a fraction short would leave the footer's last pixel under the band.
    const publish = () => root.style.setProperty("--eptcl-band-h", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--eptcl-band-h");
    };
  }, []);
  return (
    <aside ref={ref} aria-label="Announcement" className="eptcl-band-dock" data-fab-park="">
      {children}
    </aside>
  );
}
