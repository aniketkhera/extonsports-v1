"use client";

import type { CSSProperties, ReactNode } from "react";
import { makeTicker, useTick } from "./ticker";
import OrangishPill from "./OrangishPill";
import { PhoneNumber } from "./PhoneIcon";
import LogoGlobe from "./LogoGlobe";
import { CONTACT_PHONE } from "../../lib/legal";
import { BG, BOX, EMBER, INK, LABEL, ORANGE, RULE, RULE_SOFT } from "./tv-palette";
import type { BandFace } from "../board/band-face";

/* The top strip and the bottom band of the in-club React screens.
   ──────────────────────────────────────────────────────────────────────────
   Lifted out of app/reception/ReceptionBoard.tsx on 2026-10-20, unchanged, when
   the exit-door TV's promotion screen (/exit) was asked to keep "the top and
   bottom strips as we have for the reception and vestibule TVs" (Aniket). One
   copy, so the two screens cannot drift: the clock, the date and the booking line
   look the same wherever someone meets them in the building. /reception was
   pixel-diffed at 1920x1080 after the move: the running page against production
   and origin/master, and (2026-10-20) the first paint before hydration, JS off,
   against origin/master, which is where Clock's placeholder shows. Identical.
   (The band's small booking QR is /reception's only — see BookingBand's
   showBookQr, 2026-10-20.)

   Both pieces are sized in --vw / --vh, so they only render correctly inside a
   box that sets those (BOX in tv-palette.ts). The caller lays them out: the header
   in flow at the top of a flex column, the band absolute at the box's foot, with
   `BAND_GAP + BOOK_BAND` of bottom padding on the box so nothing runs under it. */

/* The clock is an external store, shared with /comingsoon — see
   ticker.ts for why it is not useState + useEffect. */
/** Visible seconds for the clock — and, since 2026-10-25, for the OFF COURT
 *  countdown on /reception, which shares it so the two always change on the same
 *  frame. Aligned to the wall clock's seconds (ticker.ts): a countdown somebody reads
 *  against the clock above it must not run up to a second behind it. */
export const secondTicker = makeTicker(1_000, { align: true });

/* The booking band — one line under the boxes, the bottom of the screen
   (2026-10-18, Aniket: "a lot of people look at the reception screen — instead of
   'view this screen at extonsports.com/reception', create a band at the bottom:
   For bookings, go to extonsports.com or scan this"; then the phone number
   "larger font", and "orangish.io in the same line as the QR code line and phone
   number"). orangish.io left, the booking line and its QR in the middle, the
   club's number right.

   It replaces CREDIT_STRIP (2026-10-15..18), a 4.8vh strip under the boxes that
   held the pill (centred), "view this screen at extonsports.com/reception" (left)
   and, from 2026-10-16, the number (right). The address line went with it.

   Its height is the QR's: BOOK_QR plus a little air. The QR is the one thing on
   /reception meant to be read by a PHONE, not an eye, and a phone needs modules
   it can resolve. At 10.4vh a module is ~3.4px at 1080p (~2.3mm on the 55") —
   comfortable from the desk, not from across the lobby. Smaller saves the boxes
   height and costs scanning distance; measure before changing either.

   BAND_GAP + BOOK_BAND cost the boxes ~10vh more than the strip did, all of it
   from the NOW / COMING UP area. Measured 2026-10-18 at 1080p and 1366x768 on a
   quiet Sunday morning and a Tuesday 7:15 pm: every COMING UP row still shows.
   NOT measured: three live groups on every sport at once — with the 4.8vh strip
   that case had ~9px of NOW height to spare at 1080p, so it will now lose rows. */
export const BOOK_BAND = "calc(13 * var(--vh))";
const BOOK_QR = "calc(10.4 * var(--vh))";
/** Air between the boxes and the band's top rule. */
export const BAND_GAP = "calc(1.6 * var(--vh))";
/** The booking line and the number — large, because both are meant to be acted on. */
const BAND_TEXT = "calc(2 * var(--vw))";
/** The pill's text. A step under BAND_TEXT: its white ground makes it read larger
 *  than bare type of the same size, and this keeps the three items looking even. */
const BAND_PILL_TEXT = "calc(1.6 * var(--vw))";
/** Where the QR goes — the same no-login page the site's "Book a court or lane"
 *  button opens. The QR image (public/reception/book-qr.svg) is GENERATED from
 *  this string; change one and regenerate the other. */
const BOOK_URL = "https://app.orangish.io/book-court/exton-sports?theme=light";

/** The badminton TV's other code (2026-11-13, PR #194; Aniket: "point the QR to the open
 *  page"): the Main Door speaker's page, which next.config.ts redirects /music to — public,
 *  no login, so the code adds no access the address did not already give; it hands the
 *  address to everyone in the hall. Close that page and this code dies with it.
 *  public/reception/music-qr.svg is GENERATED from this string (python segno, version 3,
 *  level Q — asked for M, segno boosts it when the version has room — 4-module quiet zone,
 *  #0B1623 on white); its <title> carries the URL and a test checks they agree. */
const MUSIC_URL = "https://extonsports.com/music";

/** An eighth note, drawn: the band's face has no ♪, and a TV whose fallback font lacks it
 *  would draw a box. Orange, as the band's other accents are; sized to the line's text. */
function MusicNote() {
  return (
    <svg
      viewBox="0 0 16 20" aria-hidden
      style={{ display: "inline-block", height: "0.95em", width: "auto", verticalAlign: "-0.12em", marginRight: "0.35em", overflow: "visible" }}
    >
      <path d="M7 1.5v12.2a3.6 3.2 0 1 0 1.8 2.8V6.2c2.2.4 4 1.8 4.8 4.2.5-3.8-2-6.6-4.8-7.4V1.5z" fill={ORANGE} />
    </svg>
  );
}

/** Where the version stamp sits in the band (ScreenStamp through BookingBand's `stamp`;
 *  2026-10-20, with the freeze watchdog's heartbeat): bottom right on the band's 3.42vw
 *  edge, under the phone number, at 40% white — there for someone looking for it, not
 *  for anyone reading the screen. Inside the band so it scales with the 16:9 box;
 *  absolute, so it takes no grid track and moves nothing. One copy, so /reception's
 *  (and /vestibule's) court board and the Starter Pack on /exit and /outside put it on
 *  the same pixels. It only draws on a keyed screen or with ?diag. */
export const BAND_STAMP: CSSProperties = {
  position: "absolute", right: "calc(3.42 * var(--vw))", bottom: "calc(0.9 * var(--vh))",
  fontSize: "calc(0.62 * var(--vw))", color: "rgba(255,255,255,0.40)", letterSpacing: "0.08em",
  fontVariantNumeric: "tabular-nums", lineHeight: 1, whiteSpace: "nowrap", pointerEvents: "none",
};

/* The clock, isolated so the seconds do not re-render the board.
   Aniket asked for seconds (2026-10-07). At one tick per second the whole
   board would otherwise re-run its grouping sixty times a minute for weeks;
   keeping it in its own component means only this <span> updates, and the
   board's own clock stays on the slower tick that decides which hour is "now". */
function Clock() {
  const ms = useTick(secondTicker);
  /* Before the first tick (the server render, and the frame before hydration)
     the cell holds a NO-BREAK space, 2026-10-20. A plain space collapses, the
     cell loses its line box and the header draws 9px short; then the clock
     starts and everything under it drops 9px, on every load (tv-keeper relaunches
     the TVs' pages hourly since 2026-10-20, every ten minutes before). Written as
     an escape, not the character, so no editor can quietly turn it back into a
     space, which is how it was lost when this moved out of ReceptionBoard.tsx.
     DateLine's placeholder likewise. */
  const text = ms
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
      }).format(new Date(ms))
    : "\u00a0";
  /* Tabular figures: without them the colon jitters left and right every
     second as the digit widths change, which is very visible on a wall. */
  return (
    <span style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "0.01em" }}>
      {text}
    </span>
  );
}

/* The day and date, on the header's centre line (2026-10-10).

   Asked for in three steps: "show the date and day too", then "on the same line
   as the time", then "a bit larger, same font as the header row, top center".
   So it left the clock and became the header's middle column, set in the
   title's own face, size and colour by the caller.

   The year stays in. This board runs for months unattended; a frozen clock still
   reads like a plausible time of day and a weekday repeats every seven days, so a
   wrong YEAR is the only unmistakable sign the picture is stale. (The faint dot
   by the title only appears when a fetch fails — a tv-keeper relaunch onto a
   cached page would show neither.)

   America/New_York, not the browser's zone: the VIZIOs carry whatever timezone
   they shipped with and tv-keeper does not set it.

   Same one-second ticker as the clock, so the date turns over exactly at
   midnight rather than up to a tick late. It is its own component for the same
   reason the clock is: only this text re-renders, never the board. */
function DateLine() {
  const ms = useTick(secondTicker);
  return (
    <>
      {ms
        ? new Intl.DateTimeFormat("en-US", {
            timeZone: "America/New_York",
            weekday: "long", month: "long", day: "numeric", year: "numeric",
          }).format(new Date(ms)).toUpperCase()
        : "\u00a0" /* a no-break space, not a space: see Clock (2026-10-20) */}
    </>
  );
}

/** The top strip: the club's mark and name, the date on the centre line, the clock.
 *  `stale` adds the faint dot by the title that says a screen's feed has failed —
 *  /reception's; a screen with no feed (/exit) never sets it.
 *
 *  `ghost` (2026-12-10) is BetweenBands' copy: the same row, hidden, with a no-break space
 *  where the date and the clock go (as on first paint, before the clock starts, which
 *  draws the header exactly as tall — see Clock), so it takes exactly the real header's
 *  height without ticking or drawing anything. Unset, the header is the markup it was.
 *  (`partner`, the open-play slide's Philadelphia Badminton logo beside the name, went the
 *  same day: the slides no longer draw a header of their own, and in the screen's own
 *  header a logo there would run into the date, which stays on the centre line.) */
export function ScreenHeader({ stale = false, ghost = false }: { stale?: boolean; ghost?: boolean }) {
  return (
    /* 1fr auto 1fr, not flex space-between (2026-10-10, "top center"). The
       equal outer tracks put the date on the SCREEN's centre line; with three
       flex children it would sit midway between the title's edge and the
       clock's instead, and the clock changes width every second. */
    <div
      aria-hidden={ghost || undefined}
      style={{
        display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "baseline",
        columnGap: "calc(2 * var(--vw))",
        borderBottom: `1px solid ${RULE}`,
        paddingBottom: "calc(1.2 * var(--vh))", marginBottom: "calc(1.6 * var(--vh))",
        ...(ghost ? { visibility: "hidden" } : {}),
      }}
    >
      {/* The club's mark left of the name (2026-10-16). Absolute, in room made by
          the title's own left padding, so the header row — and so the panels'
          1fr row under it — keeps its height: in flow, a mark taller than the
          type would push the header down and take that from the NOW areas,
          which have ~9px to spare when every court is busy. Centred on the
          title's line box. */}
      <div
        className="text-cond"
        style={{ color: EMBER, fontSize: "calc(2.1 * var(--vw))", letterSpacing: "0.10em", position: "relative", paddingLeft: "calc(3.6 * var(--vw))" }}
      >
        {!ghost && <LogoGlobe size="calc(2.8 * var(--vw))" ring style={{ position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)" }} />}
        EXTON SPORTS CENTER
        {stale && (
          <span
            aria-hidden
            style={{
              display: "inline-block", width: "calc(0.5 * var(--vw))", height: "calc(0.5 * var(--vw))", borderRadius: "50%",
              background: RULE, marginLeft: "calc(0.6 * var(--vw))", verticalAlign: "middle",
            }}
          />
        )}
      </div>
      {/* The title's exact style — face, size, tracking, colour — so the date
          reads as part of the header row rather than a caption under it. */}
      <div
        className="text-cond"
        style={{ color: EMBER, fontSize: "calc(2.1 * var(--vw))", letterSpacing: "0.10em", whiteSpace: "nowrap", justifySelf: "center" }}
      >
        {ghost ? "\u00a0" : <DateLine />}
      </div>
      <div className="text-cond" style={{ color: EMBER, fontSize: "calc(2.4 * var(--vw))", lineHeight: 1, justifySelf: "end" }}>
        {ghost ? <span style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "0.01em" }}>{"\u00a0"}</span> : <Clock />}
      </div>
    </div>
  );
}

/** The booking band — see BOOK_BAND. Absolute at the foot of the 16:9 box.
 *  `showBookQr` (default true — /reception) draws the small booking QR and "or scan".
 *
 *  /exit passes false (2026-10-20, Aniket on the first draft: "hide the small QR on
 *  this screen"). That screen's whole point is ONE big code, the Starter Pack's, and
 *  a second code beside it is a coin toss for whoever lifts a phone — scan the wrong
 *  one and you are booking a court instead of buying lessons. The line then reads
 *  "For bookings, go to extonsports.com", with nothing to scan, and still sits on the
 *  screen's centre line: the middle track is `auto`, so it shrinks to the words alone
 *  and the 1fr tracks either side keep it centred. The band keeps its full height
 *  (BOOK_BAND), so the strip is the same size and in the same place on both screens.
 *  With the default, the markup is exactly what it was — /reception pixel-diffed
 *  against unmodified origin/master at 1920x1080 after this change: identical.
 *
 *  `stamp` (2026-10-20) is a slot for the screen-version stamp (ScreenStamp) that
 *  the freeze watchdog's heartbeat brought, drawn inside this band after the number.
 *  With the band living here, the stamp arrives through a prop. Both screens pass
 *  <ScreenStamp style={BAND_STAMP} />, which is positioned absolutely, so it takes
 *  no grid track; unset, or on an unkeyed screen without ?diag, it renders nothing
 *  and the band is unchanged.
 *
 *  `face` (2026-11-13) is the badminton TV's: its booking code and its music code take
 *  turns in the one spot (app/board/band-face.ts says when, and why it replaced #194's
 *  separate music tile). Given a face, the middle track holds BOTH lines in one grid
 *  cell, one visible: the cell is as wide as the wider — the booking line — and the music
 *  line is right-aligned in it, so its code lands on exactly the booking code's pixels
 *  and the booking line does not move when the faces change. The hidden one is
 *  `visibility: hidden`: no pixels for a camera, no focus, no clicks, nothing for a
 *  screen reader. Unset — every other screen — or with the code hidden (showBookQr
 *  false, the extend panel up), the band is exactly the markup it was. `faceCode` false
 *  (band-face.ts's gap, the first 1.5 s of a face) hides the visible face's code too,
 *  leaving its words: read only with a face, so it changes nothing anywhere else. */
export function BookingBand({ showBookQr = true, stamp, face, faceCode = true }: { showBookQr?: boolean; stamp?: ReactNode; face?: BandFace; faceCode?: boolean } = {}) {
  /* Only ever "hidden", never "visible": a child set visible would show through the idle
     face's hidden wrapper. Unset, the image inherits, and the style is the one it was. */
  const gap = face !== undefined && showBookQr && !faceCode;
  const codeGap: CSSProperties = gap ? { visibility: "hidden" } : {};
  const bookLink = (
    <a
      href={BOOK_URL}
      aria-label="Book a court or lane at Exton Sports"
      style={{
        display: "flex", alignItems: "center", gap: "calc(1.4 * var(--vw))",
        color: "inherit", textDecoration: "none", pointerEvents: "auto", cursor: "pointer",
      }}
    >
      <span style={{ fontWeight: 500, letterSpacing: "0.02em" }}>
        For bookings, go to{" "}
        <span style={{ color: ORANGE, fontWeight: 600 }}>extonsports.com</span>
        {showBookQr && <span style={{ color: LABEL }}> or scan</span>}
      </span>
      {showBookQr && (
        /* eslint-disable-next-line @next/next/no-img-element -- a static SVG; next/image adds nothing here */
        <img
          src="/reception/book-qr.svg"
          alt={`QR code: ${BOOK_URL}`}
          style={{
            height: BOOK_QR, width: BOOK_QR, display: "block", borderRadius: "calc(0.5 * var(--vh))",
            boxShadow: "0 calc(0.4 * var(--vh)) calc(1.4 * var(--vh)) rgba(0,0,0,0.45)",
            ...codeGap,
          }}
        />
      )}
    </a>
  );
  /* The music line mirrors the booking line's shape — words, the accent word in orange,
     the grey ", scan", then the code at BOOK_QR — so the swap reads as the same sign
     saying something else, not a new thing appearing. Its accessible name starts with its
     visible words (WCAG 2.5.3). */
  const musicLink = (
    <a
      href={MUSIC_URL}
      data-music-qr
      aria-label="To change the music, scan: opens the Exton Sports speaker remote"
      style={{
        display: "flex", alignItems: "center", gap: "calc(1.4 * var(--vw))",
        color: "inherit", textDecoration: "none", pointerEvents: "auto", cursor: "pointer",
      }}
    >
      <span style={{ fontWeight: 500, letterSpacing: "0.02em" }}>
        <MusicNote />
        To change the{" "}
        <span style={{ color: ORANGE, fontWeight: 600 }}>music</span>
        <span style={{ color: LABEL }}>, scan</span>
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG; next/image adds nothing here */}
      <img
        src="/reception/music-qr.svg"
        alt={`QR code: ${MUSIC_URL}`}
        style={{
          height: BOOK_QR, width: BOOK_QR, display: "block", borderRadius: "calc(0.5 * var(--vh))",
          boxShadow: "0 calc(0.4 * var(--vh)) calc(1.4 * var(--vh)) rgba(0,0,0,0.45)",
          ...codeGap,
        }}
      />
    </a>
  );
  const middle = face === undefined || !showBookQr
    ? bookLink
    : (
      <div data-band-face={face} data-band-gap={gap ? "true" : undefined} style={{ display: "grid", justifyItems: "end", alignItems: "center" }}>
        <div style={{ gridArea: "1 / 1", visibility: face === "book" ? "visible" : "hidden" }}>{bookLink}</div>
        <div style={{ gridArea: "1 / 1", visibility: face === "music" ? "visible" : "hidden" }}>{musicLink}</div>
      </div>
    );
  return (
    /* Full width under the boxes, so it reads as its own line on the wall rather
       than as part of them.

       1fr auto 1fr: the booking line is the reason for the band, so it takes the
       middle track and stays on the screen's centre line whatever the two ends
       measure; the ends sit on the same two edges as every line above them — the
       text INSIDE /reception's badminton and squash boxes, 2.2vw root padding +
       0.22vw border + 1vw panel padding = 3.42vw each side.

       - orangish.io (2026-10-15, Aniket: a credit on every Exton surface, as a
         pill): the `tv` pill is a <span>, not a link — nobody can tap a
         television. It is 1.05em of BAND_PILL_TEXT.
       - The booking line: the address in the board's orange. The QR sits on
         white with its own quiet zone (in the SVG), because a code on #0B1623
         with no margin is one many phone cameras will not lock on to.
         The line and the QR are ONE link to BOOK_URL (2026-10-18, Aniket: "QR
         code clickable/tappable"): the page is also public at
         extonsports.com/reception, and nobody can scan a code on their own
         phone's screen. The band ignores the pointer; the link opts back in.
         Same tab, like the site's other booking links. On a television it is
         inert — nothing there clicks.
       - The club's number (2026-10-16, Aniket: "write our phone number with a
         cellphone icon to signify thats a phone"). CONTACT_PHONE is the main
         line (the IVR), the same one the site prints everywhere — never a second
         copy typed in here. Full white with the icon carrying the orange, because
         a number is only any use if it can be read off the wall and dialled. */
    <div
      style={{
        position: "absolute", left: 0, right: 0, bottom: 0, height: BOOK_BAND,
        display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center",
        columnGap: "calc(1.6 * var(--vw))", padding: "0 calc(3.42 * var(--vw))",
        borderTop: `calc(0.09 * var(--vw)) solid ${RULE_SOFT}`,
        background: "linear-gradient(180deg, rgba(248,155,114,0.10) 0%, rgba(248,155,114,0.03) 100%)",
        color: INK, fontSize: BAND_TEXT, whiteSpace: "nowrap", pointerEvents: "none",
      }}
    >
      <div style={{ justifySelf: "start", fontSize: BAND_PILL_TEXT }}>
        <OrangishPill tv />
      </div>
      {middle}
      <div style={{ justifySelf: "end", fontWeight: 500, letterSpacing: "0.06em", fontVariantNumeric: "tabular-nums" }}>
        <PhoneNumber number={CONTACT_PHONE} color={ORANGE} />
      </div>
      {stamp}
    </div>
  );
}

/** THE MIDDLE OF A TV, BETWEEN ITS TWO BANDS: where an interlude slide goes (2026-12-10).
 *  ──────────────────────────────────────────────────────────────────────────
 *  Aniket, with a photo of the vestibule TV: "for all displays on all TVs (including pages
 *  that we developed), let's keep the top and bottom band for everything.. the top with
 *  exton sports center... and the bottom with the phone number, website, etc..". Every
 *  screen drew both (ScreenHeader, BookingBand). The interlude slides (open play, the
 *  cricket league; Interlude.tsx) did not: each was laid over the WHOLE screen with a header
 *  of its own and no band, so for 10 s of every 20 or 20 of every 30 the set had no phone
 *  number and no website on it.
 *
 *  So a slide no longer covers the bands, it sits BETWEEN them. This draws the same 16:9
 *  box as every screen, transparent, with nothing in it but the middle: from just under
 *  the header's rule to the top of the band, painted the screen's ground. The screen's OWN
 *  header and band show through above and below, the same elements, so they cannot move,
 *  resize or jump when a slide comes and goes, and everything in them keeps running: the
 *  clock, the badminton band's two codes taking turns (band-face.ts), the version stamp.
 *
 *  The top edge is found without measuring anything: a hidden copy of the header
 *  (ScreenHeader `ghost`) takes the real one's height in flow, and the middle starts under
 *  it, pulled up over the header's 1.6vh margin so it meets the rule. CSS only, so it is
 *  right from the first paint, on a set whose script never runs, and at any size. The
 *  bottom edge is BOOK_BAND, the band's own height. Inside, the slide gets the screens'
 *  own room: the header's 1.6vh of air on top, BAND_GAP over the band, the box's 2.2vw at
 *  the sides; the middle spans the box's full width, so nothing of the screen (a panel's
 *  glow) shows at its edges. A slide's content is its children, a flex column's one item;
 *  a slide that is not up (UntilDeadline) renders none of this, so the screen shows.
 *
 *  ⚠️ It only lines up with a screen laid out like every TV screen is: the box padded
 *  calc(2.7 * var(--vh)) at the top, ScreenHeader first, BookingBand at the foot. */
export function BetweenBands({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        ...BOX,
        position: "absolute",
        width: "calc(100 * var(--vw))", height: "calc(100 * var(--vh))",
        left: "calc(50% - 50 * var(--vw))", top: "calc(50% - 50 * var(--vh))",
        display: "flex", flexDirection: "column", padding: `calc(2.7 * var(--vh)) 0 ${BOOK_BAND}`,
      }}
    >
      <div style={{ flex: "none", padding: "0 calc(2.2 * var(--vw))" }}>
        <ScreenHeader ghost />
      </div>
      <div
        style={{
          position: "relative", flex: 1, minHeight: 0, marginTop: "calc(-1.6 * var(--vh))",
          display: "flex", flexDirection: "column",
          padding: `calc(1.6 * var(--vh)) calc(2.2 * var(--vw)) ${BAND_GAP}`,
          background: BG, color: INK, overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
