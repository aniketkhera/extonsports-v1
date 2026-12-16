"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { PLATFORM, readKey } from "./screen-key";
import { BetweenBands, secondTicker } from "./ScreenChrome";
import { REQUEST_DEADLINE_MS, withDeadline } from "./presence-pure";
import { afterPoll, closingFace, parseClosing, since, type ClosingAnswer, type ClosingFace, type Mark, type Taken } from "./closing-pure";
import type { TvId } from "./tv-screens";
import s from "./closing.module.css";

/* THE CLOSING SCREEN, ON EVERY TV (2026-12-15).
   ──────────────────────────────────────────────────────────────────────────
   Around the last booking of the day: "last ones out, please lock up", with the lockbox code
   on the TVs allowed to show it, and the four steps beside a photo of the box. Why, when, and
   every rule about the digits are in closing-pure.ts; the pictures Aniket approved are the
   mock-ups of 15 Dec 2026.

   TWO PARTS. ClosingProvider goes around a TV's whole page (TvScreen.tsx) and asks the
   platform; ClosingScreen, beside the interlude, draws. The board under it stays mounted, so
   its chime, its announcements and its feed carry on, and it is current the moment this comes
   down. While it is up no slide shows (Interlude.tsx) and the two boards that can draw the
   unbooked-court layout draw their normal one (SportBoard, ReceptionBoard): in the club box's
   shell, live pictures would otherwise be laid over this page.

   BETWEEN THE BANDS (BetweenBands, Aniket's rule of 10 Dec), so the mock-up's "Trouble with the
   lockbox?" line, which sat in the band, is at the foot of the page.

   ONLY A PAIRED TV ASKS. With no board key there is no request and no DOM, and the public
   pages are what they were. */

const ClosingCtx = createContext<ClosingFace | null>(null);

/** Is the closing screen up? False on every page without a board key. */
export function useClosingUp(): boolean {
  return useContext(ClosingCtx) !== null;
}

const PHOTO = "/closing/lockbox.jpg";
const KEYPAD = "/closing/keypad.jpg";

const mark = (): Mark => ({ perf: performance.now(), wall: Date.now() });

async function ask(key: string): Promise<{ status: number; answer: ClosingAnswer | null }> {
  try {
    return await withDeadline(REQUEST_DEADLINE_MS, async (signal) => {
      const res = await fetch(`${PLATFORM}/api/public/closing-screen`, {
        cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { Authorization: `Bearer ${key}` }, signal,
      });
      return { status: res.status, answer: res.status === 200 ? parseClosing(await res.json()) : null };
    });
  } catch {
    return { status: 0, answer: null }; // no network, not JSON, or the deadline
  }
}

/** `tv`: which set this is, so that its words never send anyone to the TV they are reading. */
export function ClosingProvider({ tv, children }: { tv: TvId; children: ReactNode }) {
  const [face, setFace] = useState<ClosingFace | null>(null);

  useEffect(() => {
    const key = readKey();
    if (!key) return;
    let stopped = false;
    let asking = false;
    let taken: Taken | null = null;
    let shown = "null";
    /** When the last poll finished, and how long to wait after it. */
    let due: { from: Mark; waitMs: number } | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      asking = true;
      const sent = mark();
      const { status, answer } = await ask(key);
      if (stopped) return;
      asking = false;
      const got = mark();
      const next = afterPoll(taken, status, answer, sent, got);
      taken = next.taken;
      due = { from: got, waitMs: next.waitMs };
      clearTimeout(timer);
      timer = setTimeout(look, next.waitMs + 20);
      look();
    };

    /* Draw what is true now, and ask again when it is time: when the timer above says so, to
       the moment, and every second on the header clock's tick, which a TV's browser cannot lose
       in standby the way it can one timer (ticker.ts guards it). Nothing is remembered from
       before, so a page loaded in the middle of the window works it all out from its first
       answer. */
    const look = () => {
      const at = mark();
      const next = closingFace(taken, at, tv);
      const sig = JSON.stringify(next);
      if (sig !== shown) { shown = sig; setFace(next); }
      if (!asking && due && since(due.from, at) >= due.waitMs) void poll();
    };

    /* The pictures now, not when the page goes up hours later on whatever the line is like
       then. Held here, so the browser keeps them for the page's own <img>s. */
    const pictures = [PHOTO, KEYPAD].map((src) => { const i = new Image(); i.src = src; return i; });

    const off = secondTicker.subscribe(look);
    void poll();
    return () => { stopped = true; clearTimeout(timer); off(); pictures.length = 0; };
  }, [tv]);

  return <ClosingCtx.Provider value={face}>{children}</ClosingCtx.Provider>;
}

/* An open padlock, as on the button's own picture. */
function OpenLock() {
  return (
    <svg viewBox="0 0 42 46" aria-hidden>
      <rect x="3" y="20" width="30" height="24" rx="4.5" fill="#F89B72" />
      <path d="M24.4 21V12a7.5 7.5 0 0 1 15 0v3" fill="none" stroke="#F89B72" strokeWidth="5" strokeLinecap="round" />
      <path d="M18 29v6" stroke="#0B1623" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

/** Do the words name more than one TV? ("On the reception TV" is drawn larger.) */
const several = (tvs: string[]) => !tvs.includes("TV");

/** PAGE 1: what to do on the left, the code (or where it is) on the right. */
function CodePage({ f }: { f: ClosingFace }) {
  return (
    <section className={`${s.page} ${s.p1} ${s.one}`}>
      <div className={s.say}>
        {f.after ? (
          <div>
            <p className={s.now}>Last booking has ended</p>
            {f.lightsOffAt && <p className={s.lights}>Court lights go off at {f.lightsOffAt}</p>}
          </div>
        ) : (
          <p className={s.now}>Last booking of the day<br />ends at {f.endsAt}</p>
        )}
        {f.after
          ? <h1 className={s.askAfter}>Last ones out,<br />please<br /><em>lock up now</em></h1>
          : <h1 className={s.ask}>Last ones out,<br /><em>please lock up</em></h1>}
        {f.code
          ? <p className={s.carry}>Take a photo of the code.<br />You need it outside.</p>
          : <p className={s.carry}>You need the code outside,<br />left of the front doors.</p>}
      </div>
      <div className={s.panel}>
        <div className={s.panelLabel}>Lockbox code</div>
        {f.code ? (
          <>
            <div className={s.digits}>
              <span>{f.code.groups[0]}</span>
              <span>{f.code.groups[1]}</span>
            </div>
            <div className={s.place}>Outside, left of the front doors</div>
          </>
        ) : f.onTvs ? (
          <>
            <div className={`${s.where} ${several(f.onTvs) ? s.several : ""}`}>
              {f.onTvs.map((line) => <div key={line}>{line}</div>)}
            </div>
            <div className={s.place}>and in your booking email</div>
          </>
        ) : (
          <>
            <div className={s.where}>In your<br />booking<br />email</div>
            {f.phone && <div className={s.place}>No email? Call {f.phone}</div>}
          </>
        )}
      </div>
    </section>
  );
}

/* PAGE 2's steps say what the key-box emails say (orangish-app lib/lockbox-guide.ts): change one
   and change the other. ⛔ The door does not lock by itself, and others may still be playing.
   The box locks when its cover clicks shut, and then the key only goes back with the code typed
   again. So step 2 says to leave it open. Until 16 Dec 2026 step 4 said "Box shut? Type the code
   again." and Aniket asked why. */
const STEPS: { title: string; line: ReactNode }[] = [
  { title: "Open the lockbox", line: <>Outside, on the wall left of the front doors.<br />Type the code, then press the unlock button.</> },
  { title: "Take the key", line: "Pull the bottom cover down. Leave it open." },
  { title: "Lock the front door", line: "Use the key. It does not lock by itself." },
  { title: "Put the key back", line: "Push the cover up until it clicks shut." },
];

/** PAGE 2: where the box is, which button, and the four steps. */
function StepsPage({ f }: { f: ClosingFace }) {
  return (
    <section className={`${s.page} ${s.p2} ${s.two}`}>
      <div className={s.left}>
        <div className={s.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a TV page */}
          <img className={s.scene} src={PHOTO} alt="The lockbox, a black keypad box on the outside wall to the left of the front doors" />
          <span className={s.frame} />
          <span className={s.boxTag}>Lockbox</span>
          <span className={s.doorTag}>Front doors</span>
          <div className={s.zoom}>
            <div className={s.pad}>
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img src={KEYPAD} alt="The keypad: the unlock button is at the bottom right" />
              <span className={s.ring} />
              <span className={s.pointer} />
            </div>
            <p><OpenLock />After the code, press<b>the unlock button</b></p>
          </div>
        </div>
        <p className={s.others}><b>If others are still playing,</b> don’t lock up yet.<br />Leave the door unlocked for them.</p>
      </div>
      <div className={s.right}>
        <div className={s.who}>Last ones out, please lock up</div>
        <div className={s.strip}>
          <div>
            <div className={s.stripLabel}>Lockbox code</div>
            {f.code && <div className={s.until}>Works until {f.code.until}</div>}
          </div>
          {f.code ? (
            <div className={`${s.stripDigits} ${f.code.groups.join("").length > 7 ? s.long : ""}`}>
              <span>{f.code.groups[0]}</span>
              <span>{f.code.groups[1]}</span>
            </div>
          ) : f.onTvs ? (
            <div className={`${s.stripWhere} ${several(f.onTvs) ? s.stripSeveral : ""}`}>
              {f.onTvs.slice(0, 2).join(" ")}{several(f.onTvs) ? <br /> : " "}{f.onTvs.slice(2).join(" ")}
              <small>and in your booking email</small>
            </div>
          ) : (
            <div className={s.stripWhere}>In your booking email{f.phone && <small>No email? Call {f.phone}</small>}</div>
          )}
        </div>
        <ol className={s.steps}>
          {STEPS.map((x, i) => (
            <li key={x.title}>
              <span className={s.n}>{i + 1}</span>
              <div><h2>{x.title}</h2><p>{x.line}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Which page is up, and that another is coming: the lit half on its page's own clock. */
function Marker() {
  return (
    <div className={s.marker} aria-hidden>
      <div className={s.part}>The code<div className={`${s.lit} ${s.one}`}>The code</div></div>
      <div className={s.part}>How to lock up<div className={`${s.lit} ${s.two}`}>How to lock up</div></div>
    </div>
  );
}

/** Laid over everything before it on the page. No DOM while there is nothing to say. */
export default function ClosingScreen() {
  const f = useContext(ClosingCtx);
  if (!f) return null;
  return (
    <div className={s.cover} data-closing={f.after ? "after" : "before"}>
      <BetweenBands>
        <div className={s.body}>
          <div className={s.pages}>
            <CodePage f={f} />
            <StepsPage f={f} />
          </div>
          <div className={s.foot}>
            <Marker />
            {f.phone && <p className={s.help}>Trouble with the lockbox? Call <b>{f.phone}</b></p>}
          </div>
        </div>
      </BetweenBands>
    </div>
  );
}
