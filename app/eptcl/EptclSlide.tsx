import { ScreenHeader } from "../components/ScreenChrome";
import { BG, INK, BOX } from "../components/tv-palette";
import { EPTCL_DEADLINE_MS, EPTCL_FEE_DOLLARS, EPTCL_MAX_MATCHES, EPTCL_MIN_MATCHES, EPTCL_TEAMS } from "@/lib/eptcl";
import UntilDeadline from "./UntilDeadline";
import s from "./eptcl-slide.module.css";

/* THE 2027 CRICKET LEAGUE, as a TV slide (2026-12-09).
   ──────────────────────────────────────────────────────────────────────────
   Aniket asked for an EPTCL page on the vestibule TV and saw two mock-ups; then, through
   the open-play session: "put that on the outside tv too as a page, sale 10 sec rotation"
   and "and put that on the cricket tv too, same 10 sec rotation". This is mock-up A (all
   the details): the crest, the title, the season, the live stream, the free T-shirt, and the
   fee with the QR code to register. Facts from lib/eptcl.ts where they live there.

   2026-12-10, with the page's move to /tcl (Aniket: "name it Tennis Cricket League",
   "reduce the size of exton premier", "change the url to extonsports.com/tcl"): the name is
   TENNIS CRICKET / LEAGUE 2027, with Exton Premier a smaller line above, as on the page; and
   the QR is public/eptcl/qr-tcl.svg, which decodes to https://www.extonsports.com/tcl, under
   the address it prints. The old qr-eptcl.svg stays (its address still redirects).

   Drawn as OpenPlaySlide.tsx is: the same 16:9 box and header, literal colours (the site
   defaults to light; tv-palette.ts), every size in --px, one 1080p pixel of the box
   (eptcl-slide.module.css). One thing animates, the free T-shirt box (2026-12-10, Aniket:
   "on the tvs, glow this, or use some animation for this"): a glow layer whose OPACITY
   breathes, and the shirt icon's TRANSFORM wiggle, the two properties the TV browsers run
   without repainting (exit.module.css). The slide's turn is Interlude.tsx. Which TVs show it
   is tv-screens.ts.

   IT COMES DOWN BY ITSELF when registration closes (Aniket: "yes, hide it after Dec 31"):
   UntilDeadline hides it on the screen's own clock at the deadline, and TvScreen.tsx leaves
   it out of a build made after the deadline or with EPTCL_REGISTRATION=closed (the TVs
   reload on every deploy). */

const CREST = "/eptcl/eptcl-logo.svg";
const QR = "/eptcl/qr-tcl.svg";

export default function EptclSlide() {
  return (
    <UntilDeadline until={EPTCL_DEADLINE_MS}>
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
        <div className={s.glow} aria-hidden />
        <ScreenHeader />
        <main className={s.body}>
          <div className={s.crestCol}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a TV page */}
            <img className={s.crest} src={CREST} alt="TCL 2027 crest: Exton Premier Tennis Cricket League" width={400} height={500} />
          </div>

          <div className={s.main}>
            <div className={s.tags}>
              <span className={`${s.pill} ${s.solid}`}>Now registering</span>
              <span className={`${s.pill} ${s.line}`}>
                {EPTCL_TEAMS} teams · {EPTCL_MIN_MATCHES}–{EPTCL_MAX_MATCHES} matches guaranteed
              </span>
            </div>
            <h1 className={s.title}>
              <span className={s.a}>Exton Premier</span>{" "}
              <span className={s.b}>Tennis Cricket</span>{" "}
              <span className={s.b}>League 2027</span>
            </h1>
            <p className={s.lede}>
              Indoor tennis-ball cricket on our <b>3 cricket lanes</b>
            </p>
          </div>

          <div className={s.facts}>
            <div className={s.fact}>
              <div className={s.k}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#FFBE97" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M3 10h18M8 3v4M16 3v4" />
                </svg>
                Season
              </div>
              <div className={s.v}>
                From Sat, Jan 16<small>Finals March 20–21</small>
              </div>
            </div>
            <div className={`${s.fact} ${s.live}`}>
              <div className={s.k}>
                <span className={s.dot} aria-hidden />
                Live
              </div>
              <div className={s.v}>
                Every match streamed live<small>Live score, replays, stats</small>
              </div>
            </div>
            <div className={`${s.fact} ${s.tee}`}>
              <div className={s.k}>
                <svg viewBox="0 0 24 24" fill="#FFBE97" aria-hidden>
                  <path d="M8 3 3.5 5.6l1.9 4 2-1V21h9.2V8.6l2 1 1.9-4L16 3c-.6 1.7-2.2 2.8-4 2.8S8.6 4.7 8 3Z" />
                </svg>
                For every player
              </div>
              <div className={s.v}>
                Free T-shirt<small>at their first match</small>
              </div>
            </div>
          </div>

          <div className={s.reg}>
            <div className={s.lbl}>Entry fee</div>
            <div className={s.amt}>{`$${EPTCL_FEE_DOLLARS}`}</div>
            <div className={s.per}>per team</div>
            <div className={s.rule} />
            <div className={s.dl}>
              <small>Register by</small>Dec 31, 2026
            </div>
            <div className={s.scan}>Scan to register</div>
            <div className={s.qr}>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img src={QR} alt="QR code: extonsports.com/tcl" width={370} height={370} />
            </div>
            <div className={s.url}>
              extonsports.com/<span>tcl</span>
            </div>
          </div>
        </main>
      </div>
    </div>
    </UntilDeadline>
  );
}
