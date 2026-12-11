"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* The EPTCL band's wrapper (EptclBand.tsx). Two jobs, both for phones, where it is sticky
   under the nav (globals.css, .eptcl-band-dock):

   - It is the sticky element, and it is an <aside> because the band sits outside <main>
     (app/page.tsx says why) and should still be in a landmark.
   - It publishes the band's real height as --eptcl-band-h on <html>, which the phone
     scroll-padding uses so an anchor jump lands below nav + band. Measured, not assumed:
     the title wraps to two lines at 390 and three at 320, and further with larger text.
     Removed again if the band goes (registration closes, or a client-side navigation). */
export default function EptclBandDock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--eptcl-band-h", `${el.getBoundingClientRect().height}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--eptcl-band-h");
    };
  }, []);
  return (
    <aside ref={ref} aria-label="Announcement" className="eptcl-band-dock">
      {children}
    </aside>
  );
}
