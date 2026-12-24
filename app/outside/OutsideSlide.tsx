"use client";

import { useEffect, useState } from "react";
import useReloadOnDeploy from "../components/useReloadOnDeploy";
import { ScreenHeader, BookingBand, BAND_GAP, BOOK_BAND, BAND_STAMP } from "../components/ScreenChrome";
import ScreenStamp from "../components/ScreenStamp";
import { BG, INK, BOX } from "../components/tv-palette";
import { EPTCL_DEADLINE_MS, EPTCL_FEE_DOLLARS, EPTCL_SPORT } from "@/lib/eptcl";
import { ASKS, MESSAGES } from "../our-club/words";
import s from "./outside-slide.module.css";

/* The exit-door ("outside") TV's one slide (2026-12-24).
   ──────────────────────────────────────────────────────────────────────────
   Aniket: "let's put it up on the outside TV" (the Google review request), "remove the PBA
   slide from that.. in fact - let's do one static slide with EPL, google review, and 'its
   your club, etc'". So nothing turns here: the players' message with its six tiles
   (our-club/words.tsx, the same words as before) on the left, the league and the review
   request on the right, each with its own QR code. It replaced a 30 s round of the
   players' message, Philadelphia Badminton's open play and the league's slide.

   THE REVIEW REQUEST asks everybody the same neutral question and offers nothing for a
   review: Google's policy forbids any incentive, and asking only happy players. The code is
   public/our-club/qr-google-review.svg, generated from REVIEW_URL (Exton's own "Get more
   reviews" link, as in orangish-app lib/lockbox-guide.ts); change one and regenerate the
   other.

   THE LEAGUE says "Register by Dec 31" only until registration closes, on the screen's own
   clock (as UntilDeadline.tsx does for the other TVs' slide), then the season's dates. It
   does not say the matches are streamed: the stream that would have carried them was
   removed on 21 Dec. */

export const REVIEW_URL = "https://g.page/r/CbrYm45x1AuhEAI/review";

function useRegistrationOpen(initial: boolean): boolean {
  const [open, setOpen] = useState(initial);
  useEffect(() => {
    const check = () => setOpen(initial && Date.now() < EPTCL_DEADLINE_MS);
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [initial]);
  return open;
}

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1.8l3.15 6.55 7.2.95-5.27 4.98 1.33 7.14L12 17.95l-6.41 3.47 1.33-7.14L1.65 9.3l7.2-.95z" fill="#FFC43D" />
    </svg>
  );
}

export default function OutsideSlide({ registration }: { registration: boolean }) {
  useReloadOnDeploy();
  const open = useRegistrationOpen(registration);
  const m = MESSAGES[0];
  return (
    <div style={{ position: "absolute", inset: 0, background: BG }}>
      {/* The same 16:9 box and paddings as every other TV (BOX), so the header and the band
          land on the same pixels. */}
      <div
        style={{
          ...BOX,
          position: "absolute", background: BG, color: INK,
          width: "calc(100 * var(--vw))", height: "calc(100 * var(--vh))",
          left: "calc(50% - 50 * var(--vw))", top: "calc(50% - 50 * var(--vh))",
          display: "flex", flexDirection: "column", padding: `calc(2.7 * var(--vh)) calc(2.2 * var(--vw)) calc(${BAND_GAP} + ${BOOK_BAND})`,
          overflow: "hidden",
        }}
      >
        <ScreenHeader />

        <main className={s.body}>
          <section className={s.club}>
            <p className={s.kicker}>
              {m.kicker[0]}
              <b>{m.kicker[1]}</b>
            </p>
            <h1 className={s.title}>
              {m.head[0]} <span>{m.head[1]}</span>
            </h1>
            <p className={s.lead}>{m.lead}</p>
            <ol className={s.asks}>
              {ASKS.map((r) => (
                <li key={r.key} className={`${s.ask} ${r.alert ? s.alert : ""} ${r.notice ? s.notice : ""}`}>
                  <div className={s.askHead}>
                    <span className={s.icon}>{r.icon}</span>
                    <span className={s.askTitle}>
                      {r.title[0]}
                      <br />
                      {r.title[1]}
                    </span>
                  </div>
                  <p className={s.askLine}>{r.line}</p>
                </li>
              ))}
            </ol>
          </section>

          <aside className={s.side}>
            <section className={`${s.card} ${s.review}`}>
              <div className={s.words}>
                <div className={s.stars}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} />)}</div>
                <h2 className={s.h2}>
                  How was
                  <br />
                  your game?
                </h2>
                <p className={s.p}>
                  <b>Write us a Google review.</b> It helps others find us.
                </p>
              </div>
              <div className={s.scan}>
                <div className={s.qr}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a TV page */}
                  <img src="/our-club/qr-google-review.svg" alt="QR code: write a Google review" width={290} height={290} />
                </div>
                <span>Scan to review</span>
              </div>
            </section>

            <section className={`${s.card} ${s.epl}`}>
              <div className={s.words}>
                <div className={s.eplHead}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
                  <img className={s.crest} src="/eptcl/epl-logo.svg" alt="" width={400} height={500} />
                  <div className={s.sport}>{EPTCL_SPORT}</div>
                </div>
                <h2 className={s.h2}>
                  Exton Premier
                  <br />
                  League 2027
                </h2>
                <p className={s.p}>
                  {open ? (
                    <>
                      <b>Register by Dec 31</b>
                      <br />
                      Starts Sat, Jan 16
                      <br />${EPTCL_FEE_DOLLARS} per team
                    </>
                  ) : (
                    <>
                      <b>Starts Sat, Jan 16</b>
                      <br />
                      Finals March 20–21
                    </>
                  )}
                </p>
              </div>
              <div className={s.scan}>
                <div className={s.qr}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
                  <img src="/eptcl/qr-epl.svg" alt="QR code: extonsports.com/epl" width={290} height={290} />
                </div>
                <span>{open ? "Scan to register" : "Scan for details"}</span>
              </div>
            </section>
          </aside>
        </main>

        <BookingBand showBookQr={false} stamp={<ScreenStamp style={BAND_STAMP} />} />
      </div>
    </div>
  );
}
