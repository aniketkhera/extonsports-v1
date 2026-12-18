/* "Flyer & video" on extonsports.com/epl (/tcl until 2026-12-15), 2026-12-10.

   Aniket, 10 Dec: "put the video and flyer on extonsports.com/tcl (put up links to download or
   see there)". The files: the Winter flyer as a PDF and a 1632x2112 PNG, and the 30 s portrait
   intro video (1080x1920, h264). This section shows both on the page and links each file for
   download. They are in public/epl/ since 15 Dec, remade with the new name (the Exton Premier
   League) and crest; their first addresses, /tcl/flyer.pdf, /tcl/flyer.png, /tcl/video.mp4
   and /tcl/video-poster.jpg, redirect here one by one (next.config.ts), because people have
   linked and forwarded them.

   11 Dec: the video now has music (Aniket: "add some uplifting music to it"), an original track
   synthesised for it (nothing licensed or sampled), mastered to -14 LUFS. So the player is no
   longer `muted`: it still never autoplays, and pressing play now plays the sound.
   Later on 11 Dec (Aniket: "add the actual pictures of the turf and the net"), the Well-lit
   turf scene (18.6-22.6 s) shows three real photos of the lanes, turf and nets behind its facts;
   every other frame, the cut times and the music are unchanged.

   - The video plays inline, with the browser's own controls and a poster (public/epl/
     video-poster.jpg, the title card with the WINTER tile, at 3.0 s, 720x1280). It never
     autoplays, and preload="metadata" fetches only its header until someone presses play,
     so the 12 MB file costs a visitor nothing until then.
   - The flyer is the PNG, lazy-loaded, and opens the PDF in a new tab when tapped.
   - Two columns from md up, video | flyer, the two at one height (the columns are split in
     the ratio of their widths at equal height), and the pair is capped so that height never
     passes the viewport (flyer-video.module.css). Stacked on a phone.

   - Beside each download, a Share button (ShareButton.tsx; Aniket, 10 Dec: "with the download
     buttons for flyer and video, can we also add SHARE buttons on the website?"): on a phone
     it shares the file itself, the video or the flyer as the PNG, through the share sheet.

   The sizes in the buttons are the files' own, in bytes; lib/epl-downloads.test.mjs checks
   them against public/epl/, so a new cut of either file that changes its size fails `npm
   test` until the number here is updated.
   18 Dec: both remade for up to 24 teams and the prizes (Aniket: "make it upto 24 teams"),
   at the same addresses. Later on 18 Dec (Aniket: "The video, add a slide for cash prizes"),
   a Cash prizes scene of its own (6.31-9.3 s: the Cup's $1,000 and $500, gift vouchers for the
   Plate and Bowl); the format scene before it now ends at 6.31 s, on the music's bar, and every
   other frame, cut and the music are unchanged, so the poster is too. */

import css from "./flyer-video.module.css";
import ShareButton from "./ShareButton";

const VIDEO = { href: "/epl/video.mp4", bytes: 12_056_259 } as const;
const FLYER_PDF = { href: "/epl/flyer.pdf", bytes: 1_357_496 } as const;
const FLYER_PNG = { href: "/epl/flyer.png", bytes: 755_471 } as const;
const POSTER = "/epl/video-poster.jpg";

function size(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`;
}

const FILLED =
  "inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.72rem] transition-colors";
const OUTLINED =
  "inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.72rem] transition-colors";

export default function FlyerVideoSection() {
  return (
    <section id="flyer" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-16" aria-labelledby="epl-flyer">
      <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Spread the word</p>
      <h2 id="epl-flyer" className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 0.98 }}>
        Flyer &amp; video
      </h2>
      <p className="text-white/70 text-[1rem] mt-3 max-w-[720px]">
        Share them with your team, on WhatsApp or anywhere. Watch the video and see the flyer here, or download them.
      </p>

      <div className={`${css.pair} mt-8 grid gap-10 md:gap-8`}>
        <figure className="min-w-0 flex flex-col items-center md:items-stretch">
          <video
            controls
            playsInline
            preload="metadata"
            poster={POSTER}
            width={1080}
            height={1920}
            aria-label="Introducing the Exton Premier League 2027, Winter, tennis cricket: a 30-second video"
            className={`${css.video} block border border-[var(--color-line-2)] bg-black`}
          >
            <source src={VIDEO.href} type="video/mp4" />
          </video>
          <figcaption className="mt-4 flex flex-col items-center md:items-start gap-2">
            <span className="flex flex-wrap justify-center md:justify-start gap-2.5">
              <a href={VIDEO.href} download="epl-2027-video.mp4" className={FILLED}>
                <span className="inline-block px-5 py-3">Download the video (MP4)</span>
              </a>
              <ShareButton label="Share the video" href={VIDEO.href} fileName="EPL-Winter-2027-video.mp4" type="video/mp4" className={OUTLINED} />
            </span>
            <span className="text-mono text-[0.58rem] text-white/55">30 s · portrait · {size(VIDEO.bytes)}</span>
          </figcaption>
        </figure>

        <figure className="min-w-0 flex flex-col items-center md:items-stretch">
          <a
            href={FLYER_PDF.href}
            target="_blank"
            rel="noopener"
            className={`${css.flyer} block border border-[var(--color-line-2)] hover:border-[var(--color-ember)] transition-colors`}
            aria-label="Open the flyer (PDF) in a new tab"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={FLYER_PNG.href}
              width={1632}
              height={2112}
              loading="lazy"
              decoding="async"
              alt="The Exton Premier League 2027 Winter flyer: tennis cricket, up to 24 teams, 11–13 matches guaranteed per team, $1,000 and $500 cash prizes for the Cup winner and runner-up, gift vouchers in the Plate and the Bowl, $600 per team, register by December 31, 2026, weekends from January 16, 2027 at Exton Sports Center, every match streamed live."
              className="block w-full h-auto"
            />
          </a>
          <figcaption className="mt-4 flex flex-col items-center md:items-start gap-2">
            <span className="flex flex-wrap justify-center md:justify-start gap-2.5">
              <a href={FLYER_PDF.href} download="epl-2027-flyer.pdf" className={FILLED}>
                <span className="inline-block px-5 py-3">Download the flyer (PDF)</span>
              </a>
              <a href={FLYER_PNG.href} target="_blank" rel="noopener" className={OUTLINED}>
                <span className="inline-block px-5 py-3">Flyer image (PNG)</span>
              </a>
              <ShareButton label="Share the flyer" href={FLYER_PNG.href} fileName="EPL-Winter-2027-flyer.png" type="image/png" className={OUTLINED} />
            </span>
            <span className="text-mono text-[0.58rem] text-white/55">
              PDF {size(FLYER_PDF.bytes)} · PNG {size(FLYER_PNG.bytes)} · tap the flyer to open the PDF
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
