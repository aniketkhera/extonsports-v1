/* Small line graphics for the league page's feature strips (Aniket, 2026-12-09: "add small
   graphics with 100 feet lane, 18 feet height, etc.." and "with LIVE SCORES, REPLAYS, etc
   too"). One stroke weight, round ends, drawn in currentColor so each strip sets the colour
   (ember-ink: the deeper ember on the light theme). Decorative: the text beside each says
   the same thing, so they are aria-hidden. The flyer uses the same drawings. */

export type FeatureIcon = "light" | "lane" | "runup" | "height" | "score" | "table" | "stats";

const PATHS: Record<FeatureIcon, React.ReactNode> = {
  // A floodlight shining down on the turf.
  light: (
    <>
      <rect x="13" y="5" width="22" height="9" rx="2.5" fill="currentColor" fillOpacity="0.18" />
      <path d="M17 18 11 33M24 18v15M31 18l6 15" />
      <path d="M5 41h38" />
      <path d="M9 37h4M22 37h4M35 37h4" strokeOpacity="0.55" />
    </>
  ),
  // The lane from above, stumps at each end, and its length.
  lane: (
    <>
      <rect x="3" y="11" width="42" height="14" rx="1.5" fill="currentColor" fillOpacity="0.12" />
      <path d="M7.5 14.5v7M10.5 14.5v7M37.5 14.5v7M40.5 14.5v7" />
      <path d="M5 35h38M5 31v8M43 31v8" />
      <path d="M9.5 32 5.5 35l4 3M38.5 32l4 3-4 3" />
    </>
  ),
  // A bowler mid run-up.
  runup: (
    <>
      <circle cx="31" cy="8" r="3.6" fill="currentColor" fillOpacity="0.18" />
      <path d="M29 12.5 23 25M27.5 15.5 36 11.5M27 16l-8.5-2.5M23 25l7 6.5-2 9.5M23 25l-7.5 6.5H9" />
      <path d="M3 16h7M2 22h8M4 28h5" strokeOpacity="0.55" />
    </>
  ),
  // Floor to ceiling: the net and its height.
  height: (
    <>
      <path d="M5 5h38M5 43h38" />
      <path d="M11 8v32M17 8v32M23 8v32M29 8v32M11 16h18M11 24h18M11 32h18" strokeWidth="1.4" strokeOpacity="0.6" />
      <path d="M38 9v30M35 12l3-3 3 3M35 36l3 3 3-3" />
    </>
  ),
  // A scoreboard.
  score: (
    <>
      <rect x="4" y="10" width="40" height="28" rx="3" fill="currentColor" fillOpacity="0.12" />
      <path d="M24 10v28" />
      <path d="M11 19h6v10h-6zM31 19h6v10h-6z" />
    </>
  ),
  // A points table.
  table: (
    <>
      <rect x="5" y="7" width="38" height="34" rx="3" fill="currentColor" fillOpacity="0.12" />
      <path d="M5 16h38M5 24.5h38M5 33h38" />
      <path d="M31 16v25" strokeOpacity="0.55" />
    </>
  ),
  // A rising chart.
  stats: (
    <>
      <path d="M5 42h38" />
      <path d="M12 36v-9M21 36V18M30 36v-13M39 36V12" strokeWidth="4.5" />
      <path d="M10 18l9-8 9 6 10-9" strokeOpacity="0.55" />
    </>
  ),
};

export default function FeatureIconSvg({ kind, className = "" }: { kind: FeatureIcon; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {PATHS[kind]}
    </svg>
  );
}
