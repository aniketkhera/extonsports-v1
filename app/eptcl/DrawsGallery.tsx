"use client";

import { useRef, useState } from "react";

/* The league's 2027 draws, as tabs (Aniket, 2026-12-09: "add the draws page to the
   extonsports.com/eptcl page too"; the page is /epl now). Each tab is one page of the draws
   booklet (public/epl/draws/p1..p7.webp, generated from the schedule spreadsheet with the
   15-minute warm-up break), plus the one-page poster. Tap a page to open it full size; both
   PDFs are linked underneath. All of them moved from public/eptcl/ with the page on
   2026-12-15; their old addresses redirect to them (next.config.ts).

   A proper tab list: arrow keys, Home and End move between tabs, and only the selected
   panel is in the page, so only its image is fetched.

   2026-12-18: the 24-team draw (Aniket: up to 24 teams, 4 groups of 6, all three brackets of 8
   with quarter-finals; "update the draws too"). 141 matches, built by the eptcl-2027 sources'
   make_schedule_24.py and checked by check_schedule_24.py. New file names (public/epl/draws-24/,
   epl-2027-draw-24.*, epl-2027-draws-24.pdf), so no browser or app shows a cached 20-team page;
   the 20-team files stay where they were for links already shared. 8 pages now: the Plate and
   the Bowl each have their own. */

const PAGES = [
  { id: "overview", label: "Overview", src: "/epl/draws-24/p1.webp", w: 2112, h: 1632, alt: "Overview: the four groups of six, where each finishing place goes, the road to each final and the 10-weekend season." },
  { id: "a", label: "Group A", src: "/epl/draws-24/p2.webp", w: 2112, h: 1632, alt: "Group A: who plays whom in both legs, its 10 match days and every seed's 10 fixtures, with match numbers, dates and times." },
  { id: "b", label: "Group B", src: "/epl/draws-24/p3.webp", w: 2112, h: 1632, alt: "Group B: who plays whom in both legs, its 10 match days and every seed's 10 fixtures, with match numbers, dates and times." },
  { id: "c", label: "Group C", src: "/epl/draws-24/p4.webp", w: 2112, h: 1632, alt: "Group C: who plays whom in both legs, its 10 match days and every seed's 10 fixtures, with match numbers, dates and times." },
  { id: "d", label: "Group D", src: "/epl/draws-24/p5.webp", w: 2112, h: 1632, alt: "Group D: who plays whom in both legs, its 10 match days and every seed's 10 fixtures, with match numbers, dates and times." },
  { id: "cup", label: "Cup", src: "/epl/draws-24/p6.webp", w: 2112, h: 1632, alt: "Cup, bracket 1: quarter-finals on Sunday March 7, semi-finals on Sunday March 14, Grand Final and awards on Sunday March 21 at 2:00 PM." },
  { id: "plate", label: "Plate", src: "/epl/draws-24/p7.webp", w: 2112, h: 1632, alt: "Plate, bracket 2: quarter-finals on March 6 and 7, semi-finals on Saturday March 13, final on Saturday March 20 at 2:15 PM." },
  { id: "bowl", label: "Bowl", src: "/epl/draws-24/p8.webp", w: 2112, h: 1632, alt: "Bowl, bracket 3: quarter-finals on Saturday March 6, semi-finals on Saturday March 13, final on Saturday March 20 at 1:00 PM." },
  { id: "poster", label: "Poster", src: "/epl/epl-2027-draw-24.webp", w: 2400, h: 1553, alt: "The whole draw on one poster: the four groups, the Cup, Plate and Bowl brackets, and the season at a glance." },
] as const;

export default function DrawsGallery() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const page = PAGES[active];

  function go(i: number) {
    const n = (i + PAGES.length) % PAGES.length;
    setActive(n);
    tabs.current[n]?.focus();
  }

  return (
    <div className="mt-6">
      <div
        role="tablist"
        aria-label="Exton Premier League 2027 draws"
        className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
          else if (e.key === "Home") { e.preventDefault(); go(0); }
          else if (e.key === "End") { e.preventDefault(); go(PAGES.length - 1); }
        }}
      >
        {PAGES.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={p.id}
              ref={(el) => { tabs.current[i] = el; }}
              role="tab"
              id={`draws-tab-${p.id}`}
              aria-selected={on}
              aria-controls={`draws-panel-${p.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              className={`shrink-0 text-mono text-[0.66rem] px-4 py-2.5 border transition-colors ${
                on
                  ? "bg-[var(--color-ember)] border-[var(--color-ember)] text-black"
                  : "border-[var(--color-line-2)] text-white/70 hover:border-[var(--color-ember)] hover:text-[var(--ember-ink)]"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`draws-panel-${page.id}`}
        aria-labelledby={`draws-tab-${page.id}`}
        className="mt-2"
      >
        <a
          href={page.src}
          target="_blank"
          rel="noreferrer"
          className="group block relative border border-[var(--color-line-2)] hover:border-[var(--color-ember)] transition-colors bg-[#0A1019] shadow-[0_18px_50px_-20px_rgba(10,16,25,0.55)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={page.id} src={page.src} width={page.w} height={page.h} alt={page.alt} loading="lazy" className="w-full h-auto block" />
          {/* #fff, not text-white: the light theme remaps .text-white to navy. */}
          <span className="absolute right-3 bottom-3 bg-black/70 text-[#fff] text-mono text-[0.58rem] px-2.5 py-1.5 opacity-90 group-hover:opacity-100">
            Open full size ↗
          </span>
        </a>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 text-[0.92rem]">
        <a href="/epl/epl-2027-draws-24.pdf" target="_blank" rel="noreferrer" className="text-[var(--ember-ink)] underline">
          Download all the draws (PDF, 8 pages, Letter)
        </a>
        <a href="/epl/epl-2027-draw-24.pdf" target="_blank" rel="noreferrer" className="text-white/70 underline hover:text-[var(--ember-ink)]">
          The poster (PDF, 17 × 11 in)
        </a>
      </div>
    </div>
  );
}
