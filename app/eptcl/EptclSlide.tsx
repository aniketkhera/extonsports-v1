import { BetweenBands } from "../components/ScreenChrome";
import { EPTCL_DEADLINE_MS, EPTCL_DEADLINE_SHORT, EPTCL_FEE_DOLLARS, EPTCL_MAX_MATCHES, EPTCL_MIN_MATCHES, EPTCL_SPORT, EPTCL_TEAMS } from "@/lib/eptcl";
import UntilDeadline from "./UntilDeadline";
import s from "./eptcl-slide.module.css";

/* THE 2027 CRICKET LEAGUE, as a TV slide (2026-12-09).
   ──────────────────────────────────────────────────────────────────────────
   Aniket asked for an EPTCL page on the vestibule TV and saw two mock-ups; then, through
   the open-play session: "put that on the outside tv too as a page, sale 10 sec rotation"
   and "and put that on the cricket tv too, same 10 sec rotation". This is mock-up A (all
   the details): the crest, the title, the season, the live scoring, the free T-shirt, and the
   fee with the QR code to register. Facts from lib/eptcl.ts where they live there.

   2026-12-15 (Aniket: "let's change this to EPL - exton premier league"): the name is EXTON
   PREMIER / LEAGUE 2027, with Tennis Cricket a smaller line above, as on the crest and the
   page (from 10 Dec it was TENNIS CRICKET / LEAGUE 2027 under a small Exton Premier); and the
   QR is public/eptcl/qr-epl.svg, which decodes to https://www.extonsports.com/epl, over the
   address it prints. The old qr-tcl.svg and qr-eptcl.svg stay (their addresses redirect).

   Drawn as OpenPlaySlide.tsx is: between the TV's own header and booking band
   (BetweenBands, ScreenChrome.tsx, since 2026-12-10, Aniket: "let's keep the top and bottom
   band for everything"; until then it covered the whole screen with a header of its own
   and no band), literal colours (the site defaults to light; tv-palette.ts), every size in
   --px, one 1080p pixel of the box (eptcl-slide.module.css). One thing animates, the free
   T-shirt box (2026-12-10, Aniket: "on the tvs, glow this, or use some animation for
   this"): a glow layer whose OPACITY
   breathes, and the shirt icon's TRANSFORM wiggle, the two properties the TV browsers run
   without repainting (exit.module.css). The slide's turn is Interlude.tsx. Which TVs show it
   is tv-screens.ts.

   IT COMES DOWN BY ITSELF when registration closes (Aniket: "yes, hide it after Dec 31"):
   UntilDeadline hides it on the screen's own clock at the deadline, and TvScreen.tsx leaves
   it out of a build made after the deadline or with EPTCL_REGISTRATION=closed (the TVs
   reload on every deploy). */

const CREST = "/eptcl/epl-logo.svg";
const QR = "/eptcl/qr-epl.svg";

export default function EptclSlide() {
  return (
    <UntilDeadline until={EPTCL_DEADLINE_MS}>
    <BetweenBands>
      <div className={s.glow} aria-hidden />
      <main className={s.body}>
        <div className={s.crestCol}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a TV page */}
          <img className={s.crest} src={CREST} alt="EPL 2027 crest: Exton Premier League, tennis cricket" width={400} height={500} />
        </div>

        <div className={s.main}>
          <div className={s.tags}>
            <span className={`${s.pill} ${s.solid}`}>Now registering</span>
            <span className={`${s.pill} ${s.line}`}>
              Up to {EPTCL_TEAMS} teams · {EPTCL_MIN_MATCHES}–{EPTCL_MAX_MATCHES} matches
            </span>
          </div>
          <h1 className={s.title}>
            <span className={s.a}>{EPTCL_SPORT}</span>{" "}
            <span className={s.b}>Exton Premier</span>{" "}
            <span className={s.b}>League 2027</span>{" "}
            {/* WINTER (2026-12-10, Aniket: "add winter to the website and tv slide"): the tile
               from the flyer, under LEAGUE 2027 (eptcl-slide.module.css .winter). */}
            <span className={s.winter}>Winter</span>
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
          {/* "Every match streamed live" until 2026-12-26 (Aniket: "Remove it"): there is no
              stream. The scoring on CricClubs stands. */}
          <div className={s.fact}>
            <div className={s.k}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#FFBE97" strokeWidth={2.2} strokeLinejoin="round" aria-hidden>
                <rect x="2" y="5" width="20" height="14" rx="1.5" />
                <path d="M12 5v14M5.5 9.5h3v5h-3zM15.5 9.5h3v5h-3z" />
              </svg>
              Every match
            </div>
            <div className={s.v}>
              Scored live<small>Follow it on CricClubs</small>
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
            <small>Register by</small>{EPTCL_DEADLINE_SHORT}, 2027
          </div>
          <div className={s.scan}>Scan to register</div>
          <div className={s.qr}>
            {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
            <img src={QR} alt="QR code: extonsports.com/epl" width={370} height={370} />
          </div>
          <div className={s.url}>
            extonsports.com/<span>epl</span>
          </div>
        </div>
      </main>
    </BetweenBands>
    </UntilDeadline>
  );
}
