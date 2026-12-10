/* "Scored live on CricClubs" — the EPTCL page's live-scoring section.

   Aniket, 9 Dec 2026: EPTCL 2027 is scored on CricClubs, with the live score overlaid on the
   league's livestream. This replaced the section built earlier the same day around our own
   scoring-app mock-ups, which went with that decision.

   CricClubs is named in text only: no logo, no screenshots of its app or site, nothing in
   its look. The league's CricClubs page is not set up yet, so nothing links to it; the
   footnote says the link will follow.

   The picture is OUR stream with its score overlay (public/eptcl/scorer/stream-frame.webp),
   a design preview drawn with a sample 20-over match between made-up sides, and it says so
   twice: the tag on the frame and the footnote. Replays of the key moments come from our
   stream, as the "Every match streamed live" band above says. */

import FeatureIconSvg from "./FeatureIcons";

/** The two drawings this section adds, in FeatureIcons' hand: one stroke weight, round
 *  ends, currentColor. Decorative, as the step text says the same thing. */
function StepIcon({ kind, className = "" }: { kind: "ball" | "stream" | "stats"; className?: string }) {
  if (kind === "stats") return <FeatureIconSvg kind="stats" className={className} />;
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
      {kind === "ball" ? (
        // A tennis ball, seams and all: ball by ball.
        <>
          <circle cx="24" cy="24" r="18" fill="currentColor" fillOpacity="0.12" />
          <path d="M10.5 12.5c6.5 6 6.5 17 0 23M37.5 12.5c-6.5 6-6.5 17 0 23" />
        </>
      ) : (
        // A screen with the score along the bottom of the picture: the overlay.
        <>
          <rect x="4" y="7" width="40" height="29" rx="3" fill="currentColor" fillOpacity="0.12" />
          <path d="M20.5 14.5 28.5 19.5l-8 5z" fill="currentColor" />
          <rect x="8.5" y="28" width="31" height="4.5" rx="1" fill="currentColor" stroke="none" />
          <path d="M17 42h14M24 36v6" />
        </>
      )}
    </svg>
  );
}

const STEPS: { n: string; icon: "ball" | "stream" | "stats"; title: string; text: string }[] = [
  {
    n: "1",
    icon: "ball",
    title: "Scored ball by ball on CricClubs",
    text: "Every ball of every match is scored live on CricClubs.",
  },
  {
    n: "2",
    icon: "stream",
    title: "The live score on the stream",
    text: "The live score is overlaid on the livestream, so you can follow it as you watch.",
  },
  {
    n: "3",
    icon: "stats",
    title: "Scorecards, points tables and player stats on CricClubs",
    text: "Full scorecards, points tables and player stats for the whole league.",
  },
];

export default function ScoringSection() {
  return (
    <section id="scoring" className="scroll-mt-24 relative overflow-hidden" aria-labelledby="eptcl-scoring">
      {/* A soft ember glow behind the steps, like the home page's hero. */}
      <div aria-hidden className="pointer-events-none absolute -top-24 right-[-10%] w-[620px] h-[620px] rounded-full opacity-[0.16] blur-3xl bg-[var(--color-ember)]" />

      <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8 pb-16">
        <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Live scoring</p>
        <h2 id="eptcl-scoring" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(2.2rem,6vw,3.8rem)", lineHeight: 0.92 }}>
          Scored live
          <br />
          <span className="text-[var(--ember-ink)]">on CricClubs</span>
        </h2>
        <p className="text-white/75 text-[1.08rem] leading-relaxed mt-5 max-w-[660px]">
          Every ball is scored live on CricClubs. The live score is overlaid on the livestream, and
          full scorecards, points tables and player stats are on CricClubs.
        </p>

        <div className="grid gap-12 lg:gap-14 lg:grid-cols-[1.35fr_1fr] items-center mt-12">
          <figure className="min-w-0">
            <div className="relative border border-[var(--color-line-2)] bg-black shadow-[0_30px_60px_-25px_rgba(10,16,25,0.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/eptcl/scorer/stream-frame.webp"
                width={1600}
                height={897}
                alt="Design preview of the livestream: the live score overlaid along the bottom of the picture, with both batters, the bowler and a FREE HIT graphic."
                loading="lazy"
                className="w-full h-auto block"
              />
              {/* The tag sits on the frame's top edge, so it labels the picture without
                 covering any of it. */}
              <span className="absolute -top-3 left-4 bg-[var(--color-void)] border border-[var(--color-line-2)] text-mono text-[0.58rem] text-white/70 px-2.5 py-1">
                Design preview
              </span>
            </div>
            <figcaption className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-6">
              <span className="flex gap-3 items-start">
                <StepIcon kind="stream" className="w-7 h-7 shrink-0 text-[var(--ember-ink)]" />
                <span>
                  <span className="block text-cond-md text-white text-[1.02rem]">On the stream</span>
                  <span className="block text-white/70 text-[0.92rem] leading-snug mt-0.5">The live score, overlaid on the picture.</span>
                </span>
              </span>
              <span className="flex gap-3 items-start">
                <FeatureIconSvg kind="replay" className="w-7 h-7 shrink-0 text-[var(--ember-ink)]" />
                <span>
                  <span className="block text-cond-md text-white text-[1.02rem]">Replays</span>
                  <span className="block text-white/70 text-[0.92rem] leading-snug mt-0.5">Replays of the key moments, from the stream.</span>
                </span>
              </span>
            </figcaption>
          </figure>

          <div className="min-w-0">
            <h3 className="text-mono text-[0.62rem] text-white/60">How it works</h3>
            <ol className="mt-5 space-y-8">
              {STEPS.map((s, i) => (
                <li key={s.n} className="relative flex gap-5">
                  {/* The thread from one step to the next. */}
                  {i < STEPS.length - 1 && (
                    <span aria-hidden className="absolute left-[27px] top-[64px] -bottom-8 w-px bg-[var(--color-ember)]/45" />
                  )}
                  <span className="relative shrink-0 w-14 h-14 grid place-items-center border border-[var(--color-ember)]/60 bg-[var(--color-ink)] text-[var(--ember-ink)]">
                    <StepIcon kind={s.icon} className="w-8 h-8" />
                    <span aria-hidden className="absolute -top-2.5 -left-2.5 w-6 h-6 grid place-items-center bg-[var(--color-ember)] text-black text-cond text-[1rem] leading-none">
                      {s.n}
                    </span>
                  </span>
                  <span className="min-w-0 pt-1">
                    <span className="sr-only">Step {s.n}: </span>
                    <span className="block text-cond-md text-white text-[1.14rem] leading-tight">{s.title}</span>
                    <span className="block text-white/70 text-[0.95rem] leading-snug mt-1.5">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <p className="text-white/55 text-[0.82rem] mt-12 max-w-[760px]">
          The picture is a design preview of the stream, drawn with a sample 20-over match between
          made-up sides, not EPTCL&rsquo;s 10-over format. The link to the league&rsquo;s page on
          CricClubs will follow.
        </p>
      </div>
    </section>
  );
}
