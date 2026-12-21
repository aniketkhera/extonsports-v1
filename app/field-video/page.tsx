import type { Metadata } from "next";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import FieldVideo from "../components/FieldVideo";
import { fileSize } from "@/lib/ball-machine";
import { FIELD_BOOK_PATH, FIELD_FACTS, FIELD_VIDEO, FIELD_VIDEO_PATH, FIELD_VIDEO_POSTER } from "@/lib/field-video";
import { FIELD_PACKS_LIVE, FIELD_PACKS_PATH } from "@/lib/booking";
import { CONTACT_PHONE, CONTACT_PHONE_E164 } from "@/lib/legal";
import { COURT_RATES } from "@/lib/rates";

// www.extonsports.com/field-video: the open field, 2026-12-19 (lib/field-video.ts says why and where it
// is linked from). The price is lib/rates.ts's own Field row, so it cannot drift from the home page.
//
// Field packs, 2026-12-21 (Aniket: "set up the field packs and then put those on the website too for
// bookings"): a "Field packs" button beside "Book the field", to the buy page's Field tile by its
// short link — only while FIELD_PACKS_LIVE is on (lib/booking.ts: off until field packs are on sale).
// No pack price is written here: they are the platform's rows, shown on the buy page.

const TITLE = "The open field";
const DESCRIPTION =
  "Watch a 40-second walk through the indoor cricket field at Exton Sports Center, Exton, PA: all three lanes opened into one, 100 feet long, 30 feet wide and 18 feet high.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} · Exton Sports Center` },
  description: DESCRIPTION,
  alternates: { canonical: FIELD_VIDEO_PATH },
  // In full: Next merges metadata shallowly, so a page's openGraph replaces the layout's block.
  openGraph: {
    title: `${TITLE} · Exton Sports Center`,
    description: DESCRIPTION,
    url: `https://www.extonsports.com${FIELD_VIDEO_PATH}`,
    siteName: "Exton Sports Center",
    type: "website",
    locale: "en_US",
    images: [{ url: FIELD_VIDEO_POSTER, width: 1280, height: 720, alt: "The open field at Exton Sports Center: green turf behind the nets, with three sets of yellow stumps" }],
  },
  twitter: { card: "summary_large_image", title: `${TITLE} · Exton Sports Center`, description: DESCRIPTION, images: [FIELD_VIDEO_POSTER] },
};

const FILLED =
  "inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.72rem] transition-colors";
const OUTLINED =
  "inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.72rem] transition-colors";

export default function FieldVideoPage() {
  const rate = COURT_RATES.find((r) => r.sport === "Field");
  return (
    <div className="relative">
      <Nav />
      <main className="bg-[var(--color-void)]">
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pt-28 sm:pt-32 pb-20" aria-labelledby="field-title">
          <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">All three cricket lanes</p>
          <h1 id="field-title" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(2.2rem,6vw,3.6rem)", lineHeight: 0.96 }}>
            {TITLE}
          </h1>
          <p className="text-white/70 text-[1.05rem] mt-4 max-w-[720px]">
            Open all three lanes and you have one indoor cricket field, for a match, team practice or the kids.
            {rate ? ` $${rate.peak} an hour at peak times, $${rate.offPeak} off-peak, for the whole field.` : ""}
          </p>

          <figure className="mt-8 max-w-[960px]">
            <FieldVideo />
            <figcaption className="mt-4 flex flex-col gap-2">
              <span className="flex flex-wrap gap-2.5">
                <a href={FIELD_BOOK_PATH} className={FILLED}>
                  <span className="inline-block px-5 py-3">Book the field</span>
                </a>
                {FIELD_PACKS_LIVE && (
                  <a href={FIELD_PACKS_PATH} className={OUTLINED}>
                    <span className="inline-block px-5 py-3">Field packs</span>
                  </a>
                )}
                <a href={FIELD_VIDEO.href} download="exton-open-field.mp4" className={OUTLINED}>
                  <span className="inline-block px-5 py-3">Download the video (MP4)</span>
                </a>
              </span>
              <span className="text-mono text-[0.58rem] text-white/55">
                {FIELD_VIDEO.seconds} s · with sound · {fileSize(FIELD_VIDEO.bytes)}
              </span>
            </figcaption>
          </figure>

          <ul className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-[960px]">
            {FIELD_FACTS.map((f) => (
              <li key={f.figure} className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-4 sm:p-5">
                <span className="text-cond text-white block" style={{ fontSize: "clamp(1.7rem,4vw,2.4rem)", lineHeight: 1 }}>{f.figure}</span>
                <span className="text-white/70 text-[0.95rem] leading-snug block mt-2">{f.what}</span>
              </li>
            ))}
          </ul>

          <p className="text-white/70 text-[1rem] mt-8">
            Questions? Call or text{" "}
            <a href={`tel:${CONTACT_PHONE_E164}`} className="text-[var(--ember-ink)] underline underline-offset-4">{CONTACT_PHONE}</a>.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
