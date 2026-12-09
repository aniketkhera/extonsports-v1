import type { ReactNode } from "react";
import { ScreenHeader } from "../components/ScreenChrome";
import { BG, INK, BOX } from "../components/tv-palette";
import s from "./open-play.module.css";

/* PHILADELPHIA BADMINTON'S OPEN PLAY, as a TV slide (2026-12-08).
   ──────────────────────────────────────────────────────────────────────────
   Aniket sent their flyer (two copies of one 464x600 image) with: "make them cleaner,
   sharper.. once done, change the colors to Exton Sports Center colors and put them up
   on the badminton and outside TVs as new slides - 10 seconds per slide". Then "change
   logo from extonsports to phila badminton (logo)", then "add a logo of Phila Badminton
   also - next to Exton Sports", and, asked whether to keep both, "Keep both".

   EVERY WORD IS THE FLYER'S, the days, times, prices and phone number included, even
   where the club's own records disagree: on 8 Dec nothing was booked for badminton after
   9:30 PM on a Friday, and the badminton board calls Tue and Thu 5:30-7:30 "junior
   coaching". He was told, and left the flyer as it is.

   THE ZELLE CODE. The flyer's own was too small to scan, so the slide first went up
   without it (Aniket: "Go up now, no QR"). He then sent the link and the code itself. Both
   pay PHILADELPHIA BADMINTON LLC (philadelphiabadminton@gmail.com), not the club.
   public/academies/pb-zelle-qr.svg is that link, encoded with qrcode (error correction M,
   4-module quiet zone) and decoded back to the exact link. His image of the code carries the
   same name, token and action in another order. Never redraw it from anything else.

   The logo is Philadelphia Badminton's own (philadelphiabadminton.com), turned white for
   the dark ground: public/academies/pb-logo-white.png.

   Drawn on the same 16:9 box and header as every screen, in literal colours (never the
   site's --color-* tokens: the site defaults to light). Sizes are the 1920x1080 design's
   pixels times --px, one 1080p pixel of the box (open-play.module.css). It takes its turn
   over the TV's own screen (Interlude.tsx); which TVs show it is tv-screens.ts. */

const DAYS = [
  { day: "TUE", times: ["5:30–7:30 PM", "7:30–9:30 PM"] },
  { day: "WED", times: ["7:30–9:30 PM"] },
  { day: "THU", times: ["5:30–7:30 PM", "7:30–9:30 PM"] },
  { day: "FRI", times: ["9:00–11:00 PM"] },
];

const STEPS: ReactNode[] = [
  "Scan the QR code below",
  <>
    Text <span className={s.phone}>412-951-3916</span> which day and time you choose for members open play
  </>,
  "Get confirmation and come in to play on the day you confirmed",
];

/* Line icons, 24x24, in the text's colour. */
const icon = (body: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {body}
  </svg>
);
const ICONS = {
  floor: icon(<><path d="M3 17h18M3 21h18M3 13l9-8 9 8" /><path d="M8 17v4M13 17v4M18 17v4" /></>),
  light: icon(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  height: icon(<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />),
  people: icon(<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.6" /><path d="M16 14.2c2.9.2 5 2.6 5 5.8" /></>),
  swap: icon(<path d="M4 8h14l-4-4M20 16H6l4 4" />),
  check: icon(<path d="M4 12.5l5 5L20 6.5" />),
};

const FEATURES: [keyof typeof ICONS, string][] = [
  ["floor", "Sprung wood floors"],
  ["light", "Good lighting"],
  ["height", "24 ft clear height"],
];

// 2026-12-10: 8 → 6. Aniket: "change this to a max of 6 people per court on both tvs" (PB's own
// flyer said 8; the site's badminton booking cap is 6 per court too, Footer.tsx).
const NOTES: [keyof typeof ICONS, string][] = [
  ["people", "Admission restricted to a maximum of 6 people per court."],
  ["swap", "Take turns to play doubles games."],
];

/* A badminton court from above, to scale: 44 ft x 20 ft at 10 units a foot. */
function Court() {
  const line = "#F89B72";
  const fill = "#16283B";
  return (
    <svg viewBox="-20 -20 480 240" aria-hidden>
      <rect x="0" y="0" width="440" height="200" rx="2" fill={fill} />
      <g fill="none" stroke={line} strokeWidth="3.2" strokeLinecap="square">
        <rect x="0" y="0" width="440" height="200" />
        <line x1="0" y1="15" x2="440" y2="15" />
        <line x1="0" y1="185" x2="440" y2="185" />
        <line x1="155" y1="0" x2="155" y2="200" />
        <line x1="285" y1="0" x2="285" y2="200" />
        <line x1="25" y1="0" x2="25" y2="200" />
        <line x1="415" y1="0" x2="415" y2="200" />
        <line x1="0" y1="100" x2="155" y2="100" />
        <line x1="285" y1="100" x2="440" y2="100" />
      </g>
      <line x1="220" y1="-10" x2="220" y2="210" stroke="#FFFFFF" strokeWidth="5" />
      <circle cx="220" cy="-10" r="6" fill="#FFFFFF" />
      <circle cx="220" cy="210" r="6" fill="#FFFFFF" />
      <g transform="translate(318 58) rotate(-28)">
        <path d="M0 0 L-34 -16 L-34 16 Z" fill="#FFFFFF" opacity="0.92" />
        <path d="M-34 -16 L-34 16 M-11 -5 L-34 -8 M-11 5 L-34 8 M-22 -10 L-22 10" stroke={fill} strokeWidth="1.6" />
        <circle cx="3" cy="0" r="7" fill={line} />
      </g>
      <path d="M236 132 Q 270 70 304 66" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 7" opacity="0.6" />
    </svg>
  );
}

const PB_LOGO = "/academies/pb-logo-white.png";
const ZELLE_QR = "/academies/pb-zelle-qr.svg";

export default function OpenPlaySlide() {
  return (
    <div style={{ position: "absolute", inset: 0, background: BG }}>
      <div
        style={{
          ...BOX,
          position: "absolute", background: BG, color: INK,
          width: "calc(100 * var(--vw))", height: "calc(100 * var(--vh))",
          left: "calc(50% - 50 * var(--vw))", top: "calc(50% - 50 * var(--vh))",
          display: "flex", flexDirection: "column", padding: "calc(2.7 * var(--vh)) calc(2.2 * var(--vw)) calc(2.4 * var(--vh))",
          overflow: "hidden",
        }}
      >
        <ScreenHeader
          partner={
            // eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a TV page, as ccca-shield.png
            <img src={PB_LOGO} alt="Philadelphia Badminton" width={492} height={579} style={{ height: "calc(3.3 * var(--vw))", width: "auto", display: "block" }} />
          }
        />

        <main className={s.body}>
          <section className={s.r1}>
            <div className={s.lead}>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img className={s.pb} src={PB_LOGO} alt="" width={492} height={579} />
              <div className={s.tags}>
                <span className={`${s.tag} ${s.tagSolid}`}>Open play</span>
                <span className={`${s.tag} ${s.tagLine}`}>4 nights a week</span>
              </div>
              <h1 className={s.title}>
                <span>Badminton</span>
                <span>Open play</span>
              </h1>
              <p className={s.kicker}>
                <b>Weekdays special</b> at Exton
              </p>
              <div className={s.feats}>
                {FEATURES.map(([i, t]) => (
                  <span key={t} className={s.feat}>{ICONS[i]}{t}</span>
                ))}
              </div>
            </div>

            <div className={s.card}>
              <div className={s.lbl}>Membership</div>
              <div className={s.price}>
                <span className={s.was}>$50</span>
                <span className={s.now}>$40</span>
                <span className={s.disc}>
                  <span className={s.discP}>20%</span>
                  <span className={s.discS}>off</span>
                  <span className={s.discS}>first month</span>
                </span>
              </div>
              <p className={s.sub}>first month, then <b>$50 per month</b></p>
              <p className={s.sub}>for 2 hours, once a week, on the weekday you pick</p>
              <hr className={s.rule} />
              <div className={s.drop}>Or drop-in<b>$15</b><i>per visit</i></div>
              <div className={s.save}>{ICONS.check}Save $10 per month by choosing membership</div>
            </div>
          </section>

          <section className={s.r2}>
            <div className={s.newLabel}>New with<br />membership</div>
            {DAYS.map((d) => (
              <div key={d.day} className={s.day}>
                <div className={s.dayName}>{d.day}</div>
                {d.times.map((t) => <div key={t} className={s.dayTime}>{t}</div>)}
              </div>
            ))}
          </section>

          <section className={s.r3}>
            <div className={s.how}>
              <div className={s.howLbl}>How to sign up</div>
              <div className={s.steps}>
                {STEPS.map((x, i) => (
                  <div key={i} className={s.step}>
                    <div className={s.stepN}>{i + 1}</div>
                    <div className={s.stepX}><span>{x}</span></div>
                  </div>
                ))}
              </div>
            </div>
            <div className={s.side}>
              <div className={s.court}><Court /></div>
              {NOTES.map(([i, t]) => (
                <div key={t} className={s.note}>{ICONS[i]}{t}</div>
              ))}
            </div>
            <div className={s.qrBox}>
              <div className={s.qrLbl}>Scan to pay with Zelle</div>
              <div className={s.qrCard}>
                {/* eslint-disable-next-line @next/next/no-img-element -- as the logo */}
                <img className={s.qr} src={ZELLE_QR} alt="Zelle code: pay Philadelphia Badminton LLC" width={65} height={65} />
                <div className={s.zelle}>Zelle</div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
