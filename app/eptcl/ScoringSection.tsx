/* "Scored live on CricClubs" — the league page's live-scoring section (/epl).

   Aniket, 9 Dec 2026: the 2027 league is scored on CricClubs. CricClubs is named in text only:
   no logo, no screenshots of its app or site, nothing in its look. The league's CricClubs page
   is not set up yet, so nothing links to it; the footnote says the link will follow.

   26 Dec 2026: no livestream. Until then this section also promised the score overlaid on our
   stream, and replays from it, with a design preview of the picture (public/eptcl/scorer/
   stream-frame.webp, still served, shown nowhere). The coaching stream it would have used was
   removed on 21 Dec, and Aniket took the promise off the page, the TV slide, the sign-up
   email, the flyers and the video. */

import FeatureIconSvg, { type FeatureIcon } from "./FeatureIcons";

const PARTS: { icon: FeatureIcon; title: string; text: string }[] = [
  { icon: "score", title: "Live score", text: "Every ball of every match is scored live on CricClubs." },
  { icon: "table", title: "Points tables", text: "The standings in every group, on CricClubs all season." },
  { icon: "stats", title: "Scorecards & stats", text: "Full scorecards and player stats for the whole league." },
];

export default function ScoringSection() {
  return (
    <section id="scoring" className="scroll-mt-24 relative overflow-hidden" aria-labelledby="eptcl-scoring">
      {/* A soft ember glow behind the cards, like the home page's hero. */}
      <div aria-hidden className="pointer-events-none absolute -top-24 right-[-10%] w-[620px] h-[620px] rounded-full opacity-[0.16] blur-3xl bg-[var(--color-ember)]" />

      <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8 pb-16">
        <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Live scoring</p>
        <h2 id="eptcl-scoring" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(2.2rem,6vw,3.8rem)", lineHeight: 0.92 }}>
          Scored live
          <br />
          <span className="text-[var(--ember-ink)]">on CricClubs</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-3 mt-8">
          {PARTS.map((p) => (
            <div key={p.title} className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-6">
              <FeatureIconSvg kind={p.icon} className="w-10 h-10 text-[var(--ember-ink)] mb-3" />
              <h3 className="text-cond-md text-white text-[1.2rem]">{p.title}</h3>
              <p className="text-white/70 text-[0.98rem] leading-snug mt-1.5">{p.text}</p>
            </div>
          ))}
        </div>

        <p className="text-white/55 text-[0.82rem] mt-6">The link to the league&rsquo;s page on CricClubs will follow.</p>
      </div>
    </section>
  );
}
