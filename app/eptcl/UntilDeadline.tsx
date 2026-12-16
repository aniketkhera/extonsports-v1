"use client";

import { useEffect, useState, type ReactNode } from "react";

/* Shows its children only while the SCREEN's own clock is before `until` (2026-12-09).
   ──────────────────────────────────────────────────────────────────────────
   Aniket: "yes, hide it after Dec 31". The league's TV slide says "Now registering", and a TV
   stays up for weeks between reloads (the TV routes are built once, at deploy), so a check
   at build time alone would leave it advertising after the deadline. As BirthdayLine.tsx
   does, it decides on the screen's clock, every 30 s.

   OFF UNTIL IT HAS CHECKED: the server's HTML carries nothing, so a set whose script never
   runs shows an empty turn (its own screen) rather than a stale "Now registering". The slide
   first shows 9.4 s into its round at the earliest (Interlude.tsx), long after hydration. */
export default function UntilDeadline({ until, children }: { until: number; children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(Date.now() < until);
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [until]);
  return on ? <>{children}</> : null;
}
