/* "Every ball, scored live on a tablet" — the EPTCL page's live-scoring section (Aniket,
   2026-12-09: "also the scoring app details - make it pretty").

   THE SCREENS ARE DESIGN PREVIEWS. They are the cricket scorer mock-ups from 2026-10-26
   (orangish-app memory cricket-scorer-mockups: an umpire scores ball by ball on a tablet;
   the same taps drive the scorecard, the club TV and the stream graphics), rendered at the
   tablet's own 1180 x 820 in both themes. Nothing here is built yet, and the sample match is
   a 20-over game between two made-up sides — so the section says it twice: a line straight
   under the intro, and the footnote, which also says the format and rules are not EPTCL's
   (pre-merge review, 9 Dec). Every line of copy describes something a screen shows.
   Screens that still carry template placeholders ("[LEAGUE NAME]") are left out.

   Each screen is a light and a dark image (public/eptcl/scorer/<name>-{light,dark}.webp);
   globals.css shows the one for the visitor's theme. */

type Shot = { name: string; w: number; h: number; alt: string };

function Themed({ shot, className = "" }: { shot: Shot; className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/eptcl/scorer/${shot.name}-light.webp`} width={shot.w} height={shot.h} alt={shot.alt} loading="lazy" className={`theme-light-only w-full h-auto block ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/eptcl/scorer/${shot.name}-dark.webp`} width={shot.w} height={shot.h} alt={shot.alt} loading="lazy" className={`theme-dark-only w-full h-auto block ${className}`} />
    </>
  );
}

/** A tablet: a dark bezel with a camera dot, the same in both themes, as the device is. */
function Tablet({ shot, big = false }: { shot: Shot; big?: boolean }) {
  return (
    <div className={`relative bg-[#0E1825] ring-1 ring-black/40 shadow-[0_30px_60px_-25px_rgba(10,16,25,0.6)] ${big ? "rounded-[26px] p-[14px] sm:p-[18px]" : "rounded-[18px] p-[9px]"}`}>
      <span aria-hidden className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-[#2B3B4D] ${big ? "top-[6px] w-[6px] h-[6px]" : "top-[3px] w-1 h-1"}`} />
      <div className={`overflow-hidden ${big ? "rounded-[10px]" : "rounded-[7px]"}`}>
        <Themed shot={shot} />
      </div>
    </div>
  );
}

const S = (name: string, alt: string, w = 1600, h = 1113): Shot => ({ name, w, h, alt });

const LIVE = S("live", "The umpire's scoring screen: the score, both batters and the bowler at the top; keys for 0, 1, 2, 3, 4 and 6 runs, Wide, No ball, Bye, Leg bye and a large Out key, each with the umpire's signal.");

const FEATURES = [
  { k: "Signals", t: "Keys carry the umpire's own signals", d: "Wide, No ball, Bye, Leg bye and Out each show the signal the umpire already makes." },
  { k: "Auto", t: "Strike, overs and free hits look after themselves", d: "Batters swap ends, the over counts down, and a free hit is flagged on the next ball." },
  { k: "Undo", t: "Undo, or fix any ball in the over", d: "One tap undoes the last ball; any earlier ball in the over can be corrected." },
  { k: "Out", t: "A wicket opens its own sheet", d: "How out, who took the catch, and who comes in next, then confirm." },
];

const FLOW: { shot: Shot; step: string; title: string; text: string }[] = [
  { shot: S("teams", "Choosing who plays: both sides' squads, tapped into batting order."), step: "1", title: "Who is playing", text: "Tap each side's players into batting order before the first ball." },
  { shot: S("wide", "Scoring a wide: the keys change to wide plus the runs taken."), step: "2", title: "Extras in two taps", text: "Tap Wide or No ball, then the runs they ran. Free hits follow on their own." },
  { shot: S("wicket", "Recording a wicket: how out, the fielder who took the catch, and the new batter."), step: "3", title: "Wickets", text: "How out, who took it, who comes in. The bowler is credited only when it counts." },
  { shot: S("overend", "End of the over: the over's balls and runs, and a list of bowlers to pick for the next over."), step: "4", title: "End of each over", text: "The over is summed up and the umpire picks the next bowler." },
  { shot: S("result", "The result screen: Strikers win by 6 wickets, with 14 balls to spare."), step: "5", title: "The result", text: "The winning margin, worked out the moment the last run is scored." },
  { shot: S("scorecard", "The full scorecard: batting, bowling, extras, fall of wickets and runs per over."), step: "6", title: "Full scorecard", text: "Batting, bowling, fall of wickets and runs per over, live all match." },
];

export default function ScoringSection() {
  return (
    <section id="scoring" className="scroll-mt-24 relative overflow-hidden" aria-labelledby="eptcl-scoring">
      {/* A soft ember glow behind the hero tablet, like the home page's hero. */}
      <div aria-hidden className="pointer-events-none absolute -top-24 right-[-10%] w-[620px] h-[620px] rounded-full opacity-[0.16] blur-3xl bg-[var(--color-ember)]" />

      <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8 pb-16">
        <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Live scoring</p>
        <h2 id="eptcl-scoring" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(2.2rem,6vw,3.8rem)", lineHeight: 0.92 }}>
          Every ball,
          <br />
          <span className="text-[var(--ember-ink)]">scored live on a tablet</span>
        </h2>
        <p className="text-white/75 text-[1.08rem] leading-relaxed mt-5 max-w-[640px]">
          The umpire scores each ball on a tablet: one tap for the runs. Every tap updates the
          score, the scorecard and the live stream&rsquo;s graphics.
        </p>
        <p className="inline-block text-mono text-[0.6rem] text-white/65 border border-[var(--color-line-2)] px-3 py-1.5 mt-4">
          Design previews of the scoring app, shown with a sample match
        </p>

        <div className="grid gap-10 lg:grid-cols-[1.45fr_1fr] items-center mt-10">
          <Tablet shot={LIVE} big />
          <ul className="space-y-5">
            {FEATURES.map((f) => (
              <li key={f.k} className="flex gap-4">
                <span className="shrink-0 w-12 h-12 grid place-items-center border border-[var(--color-ember)]/60 text-cond-md text-[var(--ember-ink)] text-[0.72rem]">
                  {f.k}
                </span>
                <span>
                  <span className="block text-cond-md text-white text-[1.12rem] leading-tight">{f.t}</span>
                  <span className="block text-white/70 text-[0.95rem] leading-snug mt-1">{f.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <h3 className="text-cond-md text-white text-[1.35rem] mt-16">From the first ball to the final scorecard</h3>
        <ol className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 mt-6">
          {FLOW.map((s) => (
            <li key={s.step}>
              <a href={`/eptcl/scorer/${s.shot.name}-light.webp`} target="_blank" rel="noreferrer" className="block transition-transform hover:-translate-y-1" aria-label={`${s.title}: open the screen full size`}>
                <Tablet shot={s.shot} />
              </a>
              <p className="flex items-baseline gap-3 mt-4">
                <span className="text-cond text-[var(--ember-ink)] text-[1.6rem] leading-none">{s.step}</span>
                <span className="text-cond-md text-white text-[1.08rem]">{s.title}</span>
              </p>
              <p className="text-white/70 text-[0.95rem] leading-snug mt-1.5">{s.text}</p>
            </li>
          ))}
        </ol>

        <h3 className="text-cond-md text-white text-[1.35rem] mt-16">Follow it live, wherever you are</h3>
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr_0.55fr] items-end mt-6">
          <figure>
            <div className="relative border border-[var(--color-line-2)] bg-black shadow-[0_30px_60px_-25px_rgba(10,16,25,0.6)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/eptcl/scorer/stream-frame.webp" width={1600} height={897} alt="The live stream: a scorebug along the bottom with the score, both batters and the bowler, and a FREE HIT graphic." loading="lazy" className="w-full h-auto block" />
            </div>
            <figcaption className="mt-3">
              <span className="block text-cond-md text-white text-[1.05rem]">On the stream</span>
              <span className="block text-white/70 text-[0.93rem] leading-snug mt-1">A live scorebug and match graphics, like this FREE HIT, all from the same taps.</span>
            </figcaption>
          </figure>
          <figure>
            <div className="bg-[#0E1825] p-[7px] rounded-[6px] shadow-[0_24px_50px_-22px_rgba(10,16,25,0.6)]">
              <Themed shot={S("tv", "The club TV: the live score, the batters, the bowler and this over.", 1600, 902)} />
            </div>
            <div aria-hidden className="mx-auto w-16 h-2 bg-[#1F2E3E]" />
            <figcaption className="mt-3">
              <span className="block text-cond-md text-white text-[1.05rem]">On the club TV</span>
              <span className="block text-white/70 text-[0.93rem] leading-snug mt-1">The score, the batters and this over, by the lanes.</span>
            </figcaption>
          </figure>
          <figure className="max-w-[220px] mx-auto lg:mx-0 w-full">
            <div className="bg-[#0E1825] p-[6px] rounded-[26px] shadow-[0_24px_50px_-22px_rgba(10,16,25,0.6)]">
              <div className="overflow-hidden rounded-[20px]">
                <Themed shot={S("phone", "On a phone: the score and every ball, newest first.", 640, 1387)} />
              </div>
            </div>
            <figcaption className="mt-3">
              <span className="block text-cond-md text-white text-[1.05rem]">On your phone</span>
              <span className="block text-white/70 text-[0.93rem] leading-snug mt-1">Ball by ball, newest first.</span>
            </figcaption>
          </figure>
        </div>

        <p className="text-white/55 text-[0.82rem] mt-10">
          Screens shown are design previews: a sample 20-over match between made-up sides, not
          EPTCL&rsquo;s 10-over format or rules.
        </p>
      </div>
    </section>
  );
}
