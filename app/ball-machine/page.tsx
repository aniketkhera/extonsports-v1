import type { Metadata } from "next";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import { CONTACT_PHONE, CONTACT_PHONE_E164 } from "@/lib/legal";
import {
  BALL_MACHINE_GUIDE,
  BALL_MACHINE_PATH,
  BALL_MACHINE_POSTER,
  BALL_MACHINE_SAFETY,
  BALL_MACHINE_STEPS,
  BALL_MACHINE_VIDEO,
  fileSize,
} from "@/lib/ball-machine";

// www.extonsports.com/ball-machine: how to use the cricket ball machine, 2026-12-18.
// Aniket sent Sachin's how-to video and asked for "a caricature/cartoon of how to use the machine
// ... around 60 seconds" plus "a PDF guide, which we can attach or I can send via email", then
// (on the finished pair) "Yes, host it on extonsports.com. update the cricket lane bookings pages."
// This page is that host. It is the address the booking page and the booking emails link to:
// orangish-app's features.ball_machine_video_url at Exton (docs/ball-machine.md), so it must
// keep working at this path. Every fact on it is lib/ball-machine.ts's, the same as the video's
// and the PDF's. Prices are not on this page: the booking page quotes them, so they cannot drift.

const TITLE = "How to use the ball machine";
const DESCRIPTION =
  "A 70-second video and a two-page guide: aim the cricket ball machine, set the speed, swing and spin, load the feeder and stay safe. Exton Sports Center, Exton, PA.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} · Exton Sports Center` },
  description: DESCRIPTION,
  alternates: { canonical: BALL_MACHINE_PATH },
  // In full: Next merges metadata shallowly, so a page's openGraph replaces the layout's block.
  openGraph: {
    title: `${TITLE} · Exton Sports Center`,
    description: DESCRIPTION,
    url: `https://www.extonsports.com${BALL_MACHINE_PATH}`,
    siteName: "Exton Sports Center",
    type: "website",
    locale: "en_US",
    images: [{ url: BALL_MACHINE_POSTER, width: 1280, height: 720, alt: "How to use the ball machine: a cartoon ball machine at Exton Sports Center" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · Exton Sports Center`,
    description: DESCRIPTION,
    images: [BALL_MACHINE_POSTER],
  },
};

const FILLED =
  "inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.72rem] transition-colors";
const OUTLINED =
  "inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.72rem] transition-colors";

export default function BallMachinePage() {
  return (
    <div className="relative">
      <Nav />
      <main className="bg-[var(--color-void)]">
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pt-28 sm:pt-32 pb-12" aria-labelledby="bm-title">
          <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Cricket lanes</p>
          <h1 id="bm-title" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(2.2rem,6vw,3.6rem)", lineHeight: 0.96 }}>
            {TITLE}
          </h1>
          <p className="text-white/70 text-[1.05rem] mt-4 max-w-[720px]">
            It bowls tennis or leather balls. Watch the 70-second video before your session, or download the two-page guide to keep on
            your phone.
          </p>

          <figure className="mt-8 max-w-[960px]">
            <video
              controls
              playsInline
              preload="metadata"
              poster={BALL_MACHINE_POSTER}
              width={1280}
              height={720}
              aria-label="How to use the ball machine: a 70-second cartoon video with narration"
              className="block w-full h-auto border border-[var(--color-line-2)] bg-black"
            >
              <source src={BALL_MACHINE_VIDEO.href} type="video/mp4" />
            </video>
            <figcaption className="mt-4 flex flex-col gap-2">
              <span className="flex flex-wrap gap-2.5">
                <a href={BALL_MACHINE_GUIDE.href} target="_blank" rel="noopener" className={FILLED}>
                  <span className="inline-block px-5 py-3">Open the guide (PDF)</span>
                </a>
                <a href={BALL_MACHINE_VIDEO.href} download="exton-ball-machine-how-to.mp4" className={OUTLINED}>
                  <span className="inline-block px-5 py-3">Download the video (MP4)</span>
                </a>
              </span>
              <span className="text-mono text-[0.58rem] text-white/55">
                Video 70 s · {fileSize(BALL_MACHINE_VIDEO.bytes)} · guide 2 pages · {fileSize(BALL_MACHINE_GUIDE.bytes)}
              </span>
            </figcaption>
          </figure>
        </section>

        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-12" aria-labelledby="bm-steps">
          <h2 id="bm-steps" className="text-cond text-white uppercase" style={{ fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 0.98 }}>
            Five steps
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2">
            {BALL_MACHINE_STEPS.map((s, i) => (
              <li key={s.title} className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-5">
                <h3 className="text-cond-md text-[var(--ember-ink)] text-[1.15rem]">
                  {i + 1}. {s.title}
                </h3>
                <ul className="mt-3 space-y-2">
                  {s.points.map((t) => (
                    <li key={t} className="text-white/80 text-[0.98rem] leading-snug pl-4 relative">
                      <span aria-hidden className="absolute left-0 top-[0.55em] w-[6px] h-[6px] rotate-45 bg-[var(--color-ember)]" />
                      {t}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        {/* One red that reads on both themes (the site is light by default, dark by choice); the text is
           text-white/80 because globals.css maps only the listed text-white/NN steps to ink in light. */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-20" aria-labelledby="bm-safety">
          <div className="border-2 border-[#D9534F] p-5 sm:p-6 max-w-[960px]">
            <h2 id="bm-safety" className="text-cond text-[#D9534F] uppercase" style={{ fontSize: "clamp(1.6rem,4vw,2.2rem)", lineHeight: 1 }}>
              Safety first
            </h2>
            <ul className="mt-4 space-y-2">
              {BALL_MACHINE_SAFETY.map((t) => (
                <li key={t} className="text-white/80 text-[1rem] leading-snug pl-4 relative">
                  <span aria-hidden className="absolute left-0 top-[0.55em] w-[6px] h-[6px] rotate-45 bg-[#D9534F]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-white/70 text-[1rem] mt-6">
            Questions or a problem with the machine? Call or text{" "}
            <a href={`tel:${CONTACT_PHONE_E164}`} className="text-[var(--ember-ink)] underline underline-offset-4">
              {CONTACT_PHONE}
            </a>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
