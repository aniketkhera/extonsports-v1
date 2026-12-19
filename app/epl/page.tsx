import type { Metadata } from "next";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import RegisterForm from "../eptcl/RegisterForm";
import glow from "./register-glow.module.css";
import PayWithTeam from "../eptcl/PayWithTeam";
import ScoringSection from "../eptcl/ScoringSection";
import FeatureIconSvg from "../eptcl/FeatureIcons";
import FlyerVideoSection from "./FlyerVideoSection";
import VenueGallery from "./VenueGallery";
import FieldVideo from "../components/FieldVideo";
import { FIELD_VIDEO_EPL_COVER } from "@/lib/field-video";
import DrawsGallery from "../eptcl/DrawsGallery";
import {
  EPTCL_DEADLINE_LABEL, EPTCL_FACTS, EPTCL_FEE_DOLLARS, EPTCL_MAX_MATCHES, EPTCL_MIN_MATCHES, EPTCL_NAME, EPTCL_PATH, EPTCL_SPORT, EPTCL_TEAMS,
  registrationOpen,
} from "@/lib/eptcl";
import { CONTACT_PHONE, CONTACT_PHONE_E164 } from "@/lib/legal";

// www.extonsports.com/epl — the Exton Premier League 2027 (tennis cricket): the details, a
// sign-up form and the pay link. 2026-12-09 (Aniket). Every fact is lib/eptcl.ts's, which
// carries the 2027 flyer's (v7); the form posts to /api/eptcl/register.
//
// /epl since 2026-12-15, with the new name (Aniket: "let's change this to EPL - exton premier
// league"). It was /eptcl on 9 Dec and /tcl from 10 Dec (Aniket: "change the url to
// extonsports.com/tcl"), and flyers, QR codes, the intro video and emails already sent print
// both, so each stays a permanent redirect here (next.config.ts; lib/epl-redirect.test.mjs).
// Only the page moved: the sections it is built from are still in app/eptcl/ beside the TV
// slide. Everything a visitor opens, downloads or shares (the flyer, the video, the draws, the
// venue photos, the share picture) is in public/epl/, so its address matches the page's
// (Aniket, 11 Dec, on links that still said eptcl: "change to /tcl/"), and every old file
// address redirects. The crest, the QR codes, the Zelle QR that sent emails show and the
// stream picture are only shown, never linked: they stay in public/eptcl/.
//
// Contact is Exton Sports only (Aniket, 9 Dec: "just Exton Sports"). Payment is the club's
// own pay page, prefilled. The draws are the 24-team pages (public/epl/draws-24/, with the
// PDFs beside them), generated from the 141-match schedule made on 2026-12-18; the 20-team ones
// (public/epl/draws/) stay for links already shared, and are not shown.
//
// Rebuilt at most hourly, like the home page, so the form switches to "closed" within the
// hour after the deadline; the route enforces the deadline to the second regardless.

export const revalidate = 3600;

/** The link preview (WhatsApp, iMessage, Facebook, X) for extonsports.com/epl: a 1200x630
 *  card made for it, the EPL crest beside the name (with the WINTER tile under LEAGUE 2027,
 *  as in the hero), the dates, the venue, up to 24 teams, the $1,000 Cup prize and the fee.
 *  Until 2026-12-10 it was the draw poster, whose detail a preview shrinks past reading.
 *  Everything that matters sits clear of the edges, so X's 2:1 crop loses nothing. A JPEG
 *  (~155 KB), well under the ~300 KB WhatsApp is reported to allow for a preview image. A new
 *  picture gets a NEW FILE NAME, as it did on 2026-12-15: the apps keep a preview by the
 *  image's address. One object for both blocks below, so the two previews cannot drift apart;
 *  lib/epl-share-card.test.mjs checks the file and the wiring. 2026-12-18: up to 24 teams and
 *  the Cup prize, so a new name again (-24); the old name holds a copy of it, so an old preview
 *  that fetches its picture again (and /eptcl/tcl-2027-share.jpg, which redirects there) shows
 *  the new facts, not the 20-team ones. */
const SHARE_IMAGE = {
  url: "/epl/epl-2027-share-24.jpg",
  width: 1200,
  height: 630,
  alt: "Exton Premier League 2027: tennis cricket at Exton Sports Center",
};

/** The preview's second line. It leads with the sport: the name does not say it. */
const SHARE_DESCRIPTION = `Tennis-ball cricket · up to ${EPTCL_TEAMS} teams · $1,000 Cup prize · every match streamed live · $${EPTCL_FEE_DOLLARS} per team · register by December 31, 2026.`;

export const metadata: Metadata = {
  title: { absolute: `${EPTCL_NAME} · ${EPTCL_SPORT} · Exton Sports Center` },
  description:
    `Indoor tennis-ball cricket for up to ${EPTCL_TEAMS} teams in Exton, PA. $1,000 Cup prize. $${EPTCL_FEE_DOLLARS} per team, register by Dec 31, 2026. Weekends Jan 16–Mar 21.`,
  alternates: { canonical: EPTCL_PATH },
  // openGraph and twitter are set IN FULL here: Next merges metadata shallowly, so a page's
  // openGraph replaces the layout's whole block (site name, type, locale), and without a
  // twitter block X shows the home page's card.
  openGraph: {
    title: `${EPTCL_NAME} · ${EPTCL_SPORT}`,
    description: SHARE_DESCRIPTION,
    url: `https://www.extonsports.com${EPTCL_PATH}`,
    siteName: "Exton Sports Center",
    type: "website",
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${EPTCL_NAME} · ${EPTCL_SPORT}`,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const TIER_BG: Record<string, string> = { Cup: "#E8A92B", Plate: "#C9D2DC", Bowl: "#F89B72" };

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">{children}</p>;
}

function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 0.98 }}>
      {children}
    </h2>
  );
}

function Card({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-5">
      <h3 className="text-cond-md text-[var(--ember-ink)] text-[1.05rem]">{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((t) => (
          <li key={t} className="text-white/80 text-[0.98rem] leading-snug pl-4 relative">
            <span aria-hidden className="absolute left-0 top-[0.55em] w-[6px] h-[6px] rotate-45 bg-[var(--color-ember)]" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function EptclPage() {
  const open = registrationOpen();
  const phoneHref = `tel:${CONTACT_PHONE_E164}`;
  const f = EPTCL_FACTS;

  return (
    <div className="relative">
      <Nav />
      <main className="bg-[var(--color-void)]">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pt-28 sm:pt-32 pb-12">
          {/* Both columns stretch to one height (Aniket, 9 Dec: "make the crest a little smaller
             so that it vertically aligns with the left text"): the crest's top meets the tag's,
             the fee card's bottom meets the buttons'. */}
          <div className="grid gap-10 lg:grid-cols-[1fr_320px] items-end lg:items-stretch">
            <div>
              {/* The EPL 2027 crest (2026-12-15, Aniket: "option A"): EPL in the bold centre,
                 TENNIS CRICKET small above it, EXTON PREMIER LEAGUE below. A new file name with
                 the new crest (public/eptcl/epl-logo.svg; the old eptcl-logo.svg redirects to
                 it), shared with the home-page band and the TV slide; text outlined, so it needs
                 no font. On a phone it heads the page; on a desktop it sits above the fee card
                 instead (below). */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/eptcl/epl-logo.svg" width={400} height={500} alt="EPL 2027 crest: Exton Premier League, tennis cricket" className="eptcl-crest lg:hidden w-[124px] h-auto mb-7" />
              <div className="flex flex-wrap gap-2">
                <span className="inline-block bg-[var(--color-ember)] text-black text-mono text-[0.66rem] px-3 py-1.5">
                  Up to {EPTCL_TEAMS} teams · indoor championship 2027
                </span>
                {/* From the draw (Aniket, 9 Dec: "how many matches (min) each team plays (use the
                   draw)", then "make it matches (and not games)"): 8 group matches for every seed + 1-3 knockout.
                   Then "glow this too on the website, or make it a differnt color": a navy badge
                   in ember, glowing in time with the crest (globals.css .eptcl-chip-glow).
                   18 Dec: 11–13, with 4 groups of 6 (24 teams). */}
                <span className="eptcl-chip-glow inline-block text-mono text-[0.66rem] px-3 py-1.5">
                  {EPTCL_MIN_MATCHES}–{EPTCL_MAX_MATCHES} matches guaranteed per team
                </span>
              </div>
              {/* The name is EXTON PREMIER LEAGUE 2027, with Tennis Cricket a smaller line above it,
                 as on the crest (Aniket, 15 Dec: "let's change this to EPL - exton premier
                 league"). The layout is 10 Dec's, when the big lines were TENNIS CRICKET /
                 LEAGUE 2027 under a small Exton Premier (Aniket: "reduce the size of exton
                 premier"); EXTON PREMIER is a little narrower than TENNIS CRICKET, so the sizes
                 chosen for that still fit. Below lg the size follows the screen (13.5vw: the
                 longer line nearly fills a phone without wrapping, down to 320 px); from lg it
                 follows the column (9.6vw, which still fits the 600 px column at 1024 px). The
                 spaces between the lines keep the heading's text "Tennis Cricket Exton Premier
                 League 2027". The WINTER tile under it (below) makes the column taller; on a
                 desktop the fee card's column stretches with it, so the two still end level. */}
              <h1 className="text-cond text-white uppercase mt-5">
                <span className="block text-[clamp(1.55rem,6.2vw,2.6rem)]" style={{ fontWeight: 500, letterSpacing: "0.05em", lineHeight: 1 }}>
                  {EPTCL_SPORT}
                </span>{" "}
                <span className="block mt-2.5 text-[clamp(2.6rem,13.5vw,6.6rem)] lg:text-[min(6.6rem,9.6vw)]" style={{ lineHeight: 0.9 }}>
                  Exton Premier{" "}
                  <br />
                  <span className="text-[var(--ember-ink)]">League 2027</span>{" "}
                  {/* WINTER (2026-12-10, Aniket: "add winter to the website and tv slide"): the
                     filled tile he chose for the flyer, on its own line under League 2027
                     (globals.css .tcl-winter-tile; sized in em, so it follows this line). Part
                     of the heading's text, "... League 2027 Winter"; the season, not the name. */}
                  <span className="tcl-winter-tile">Winter</span>
                </span>
              </h1>
              <p className="text-white/75 text-[1.1rem] leading-relaxed mt-6 max-w-[600px]">
                Tennis-ball cricket on our <b className="text-white">3 indoor cricket lanes</b>. Weekends from{" "}
                <b className="text-white whitespace-nowrap">1:00 PM</b>, starting <b className="text-white whitespace-nowrap">January 16, 2027</b>, with finals on{" "}
                <b className="text-white whitespace-nowrap">March 20–21</b>.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                {/* Glows (2026-12-10, Aniket: "glow it"): register-glow.module.css. */}
                <a href="#register" className={`${glow.glow} inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.75rem] transition-colors`}>
                  <span className="inline-block px-6 py-3.5">Register your team</span>
                </a>
                <a href="#pay" className="inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.75rem] transition-colors">
                  <span className="inline-block px-6 py-3.5">Pay the entry fee</span>
                </a>
              </div>
              {/* On this page (Aniket, 9 Dec: "remove the arrows.. make them more prominent"):
                 outlined buttons in the site's mono caps, full-strength text, ember on hover. */}
              <nav aria-label="On this page" className="flex flex-wrap gap-2.5 mt-6">
                {[
                  ["#venue", "Venue"],
                  ["#flyer", "Flyer & video"],
                  ["#prizes", "Prizes"],
                  ["#draws", "The draws"],
                  ["#scoring", "Live scoring"],
                  ["#register", "Register"],
                  ["#pay", "Pay"],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    className="text-mono text-[0.74rem] text-white bg-[var(--color-ink)] border-2 border-[var(--color-line-2)] hover:border-[var(--color-ember)] hover:text-[var(--ember-ink)] px-5 py-3 transition-colors"
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="flex flex-col items-center justify-between gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/eptcl/epl-logo.svg" width={400} height={500} alt="EPL 2027 crest: Exton Premier League, tennis cricket" className="eptcl-crest hidden lg:block w-[160px] h-auto" />
            <div className="w-full border-2 border-[var(--color-ember)] bg-[var(--color-ink)] p-6 text-center">
              <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Entry fee</p>
              <p className="text-cond text-white" style={{ fontSize: "4.2rem", lineHeight: 1 }}>${EPTCL_FEE_DOLLARS}</p>
              <p className="text-white/70 text-[0.95rem]">per team</p>
              <p className="eptcl-tee-flip flex items-center justify-center gap-2.5 mt-4 border border-[var(--color-ember)]/50 bg-[var(--color-ember)]/10 px-3 py-2.5 text-left">
                <svg aria-hidden viewBox="0 0 24 24" className="w-7 h-7 shrink-0" fill="var(--color-ember)">
                  <path d="M8 3 3.5 5.6l1.9 4 2-1V21h9.2V8.6l2 1 1.9-4L16 3c-.6 1.7-2.2 2.8-4 2.8S8.6 4.7 8 3Z" />
                </svg>
                <span className="text-white text-[0.9rem] leading-snug">
                  <b>Free T-shirt</b> for every player at their first match
                </span>
              </p>
              <div className="border-t border-[var(--color-ember)]/40 my-4" />
              <p className="text-mono text-[0.58rem] text-white/55">Registration deadline</p>
              <p className="text-cond text-white uppercase text-[1.35rem] mt-1">{EPTCL_DEADLINE_LABEL}</p>
            </div>
            </div>
          </div>
        </section>

        {/* ── Live stream ─────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-10">
          <div className="border border-[var(--color-live)]/40 border-l-4 border-l-[var(--color-live)] bg-[var(--color-ink)] p-6 grid gap-6 md:grid-cols-[280px_1fr] items-center">
            <div>
              {/* The site's own live badge (globals.css .live-sub, --color-live): white on a red
                 that passes contrast at this size, in both themes. */}
              <span className="live-sub inline-flex items-center gap-2">
                <span className="live-dot" aria-hidden /> Live
              </span>
              <h2 className="text-cond text-white uppercase mt-3" style={{ fontSize: "clamp(1.8rem,4vw,2.4rem)", lineHeight: 0.95 }}>
                Every match
                <br />
                streamed live
              </h2>
              <p className="text-white/65 text-[0.95rem] mt-2">Every match, streamed live from the turf.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {f.stream.map((s) => (
                <div key={s.title} className="border border-[var(--color-line-2)] p-4">
                  <FeatureIconSvg kind={s.icon} className="w-9 h-9 text-[var(--ember-ink)] mb-2" />
                  <p className="text-cond-md text-white text-[1.1rem]">{s.title}</p>
                  <p className="text-white/65 text-[0.9rem] mt-1">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── The turf ────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-10">
          {/* "Well-Lit Turf" leads the features (Aniket, 9 Dec, as on the flyer), each with its
             small graphic. */}
          <div className="border border-[var(--color-line-2)] bg-[var(--color-line-2)] grid gap-px sm:grid-cols-2 lg:grid-cols-[270px_repeat(3,1fr)]">
            <div className="bg-[var(--color-ink)] p-5 flex items-center gap-4">
              <FeatureIconSvg kind="light" className="w-12 h-12 shrink-0 text-[var(--ember-ink)]" />
              <div>
                <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Indoor cricket</p>
                <h2 className="text-cond text-white uppercase text-[1.7rem] leading-none mt-1 whitespace-nowrap">Well-Lit Turf</h2>
              </div>
            </div>
            {f.turf.map((t) => (
              <div key={t.label} className="bg-[var(--color-ink)] p-5 flex items-center gap-4">
                <FeatureIconSvg kind={t.icon} className="w-12 h-12 shrink-0 text-[var(--ember-ink)]" />
                <div>
                  <p className="text-cond text-white uppercase whitespace-nowrap" style={{ fontSize: "clamp(1.9rem, 2.6vw, 2.6rem)", lineHeight: 1 }}>
                    {t.value}
                    <span className="text-[var(--ember-ink)] ml-1.5" style={{ fontSize: "clamp(0.95rem, 1.45vw, 1.2rem)" }}>{t.unit}</span>
                  </p>
                  <p className="text-mono text-[0.6rem] text-white/60 mt-2">{t.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Format, rules, tiers, schedule ─────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-14" aria-labelledby="eptcl-details">
          <h2 id="eptcl-details" className="sr-only">League details</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Tournament format" items={f.format} />
            <Card title="Guaranteed matches & rules" items={f.rules} />
            <div className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-5">
              <h3 className="text-cond-md text-[var(--ember-ink)] text-[1.05rem]">Three championship tiers</h3>
              <ul className="mt-3 space-y-2.5">
                {f.tiers.map((t) => (
                  <li key={t.name} className="flex items-baseline gap-3 text-white/80 text-[0.98rem]">
                    <span className="text-cond-md text-black text-[0.8rem] px-2 py-0.5 shrink-0" style={{ background: TIER_BG[t.name] }}>{t.name}</span>
                    <span><b className="text-white">{t.bracket}:</b> {t.who} ({t.rounds})</span>
                  </li>
                ))}
              </ul>
            </div>
            <Card title="Schedule & timeline" items={[`Starts ${f.start}`, f.days, `Championship finals: ${f.finals}`]} />
            {/* Prizes (2026-12-18, Aniket): on top of the trophies, cash for the Cup's winner and
               runner-up, gift vouchers for the Plate's and the Bowl's. Full width, under the
               four cards, as the prizes band sits under them on the flyer. */}
            <div id="prizes" className="scroll-mt-24 md:col-span-2 border-2 border-[var(--color-ember)] bg-[var(--color-ink)] p-5">
              <h3 className="text-cond-md text-[var(--ember-ink)] text-[1.05rem]">Trophies, plus prizes</h3>
              <ul className="mt-3 grid gap-3 md:grid-cols-3">
                {f.prizes.map((p) => (
                  <li key={p.name} className="border border-[var(--color-line-2)] p-4">
                    <p className="flex items-baseline gap-2.5">
                      <span className="text-cond-md text-black text-[0.8rem] px-2 py-0.5 shrink-0" style={{ background: TIER_BG[p.name] }}>{p.name}</span>
                      <b className="text-white text-[0.98rem]">{p.bracket}</b>
                    </p>
                    <p className="mt-3 text-white/60 text-mono text-[0.6rem]">Winner</p>
                    <p className="text-cond text-white uppercase text-[1.6rem] leading-none mt-1">{p.winner}</p>
                    <p className="mt-3 text-white/60 text-mono text-[0.6rem]">Runner-up</p>
                    <p className="text-cond text-white uppercase text-[1.25rem] leading-none mt-1">{p.runnerUp}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── The venue (2026-12-11, Aniket: "See if you can do a collage of these and put it
           up extonsports.com/tcl page as the venue pics", now /epl): his eight photos of the lanes as a
           mosaic, each opening larger (VenueGallery.tsx, venue-photos.ts). Here, straight after
           the league's facts, so a captain deciding whether to enter sees where the matches
           are played before the share materials and the draws; first in "On this page" to
           match. "Used together as one field": Aniket, 10 Dec ("for tcl, we will use all 3
           lanes together, so no individual lanes"). ──────────────── */}
        <section id="venue" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-16" aria-labelledby="epl-venue">
          <Label>Where you&rsquo;ll play</Label>
          <H2 id="epl-venue">The venue</H2>
          <p className="text-white/70 text-[1rem] mt-3 max-w-[720px]">
            Every match is played on the indoor cricket turf at Exton Sports Center: the three netted
            lanes you see here, used together as one field for the league.
          </p>
          {/* 2026-12-19, Aniket: "Add the video to the EPL page". Above the photos: it shows the three
              lanes opened into the one field this section describes. */}
          <FieldVideo className="mt-8 max-w-[960px]" still={FIELD_VIDEO_EPL_COVER} />
          <VenueGallery />
        </section>

        {/* ── Flyer & video (2026-12-10, Aniket: "put the video and flyer on extonsports.com/tcl
           (put up links to download or see there)", now /epl): FlyerVideoSection.tsx. Here, after the
           facts the flyer repeats and the venue, and before the draws, so a visitor who has
           read what the league is finds the things to share it with next. ──── */}
        <FlyerVideoSection />

        {/* ── The draws ───────────────────────────────────────── */}
        <section id="draws" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-16" aria-labelledby="eptcl-draw">
          <Label>Road to the finals</Label>
          <H2 id="eptcl-draw">The draws</H2>
          {/* 2026-12-18: the 24-team draw, 141 matches (DrawsGallery.tsx has where it comes from). */}
          <p className="text-white/70 text-[1rem] mt-3 max-w-[720px]">
            Four groups of six play a double round-robin. Where you finish decides your bracket: 1st and
            2nd go to the Cup, 3rd and 4th to the Plate, 5th and 6th to the Bowl. Every match number, date
            and start time is here; team names go into the seeds after registration closes.
          </p>
          <DrawsGallery />
        </section>

        {/* ── Live scoring ────────────────────────────────────── */}
        <ScoringSection />

        {/* ── Register ───────────────────────────────────────── */}
        <section id="register" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-14">
          <div className="grid gap-10 lg:grid-cols-[1fr_440px]">
            <div>
              <Label>Sign up</Label>
              <H2>Register your team</H2>
              <ol className="mt-5 space-y-4">
                {[
                  ["1", "Register", "Your team name and one primary contact: name, email and phone."],
                  ["2", "Pay $" + EPTCL_FEE_DOLLARS, `By ${EPTCL_DEADLINE_LABEL}, by card or Zelle. We email you how to pay.`],
                  ["3", "Play", `The season starts ${f.start}, with finals on ${f.finals}.`],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex gap-4">
                    <span className="text-cond text-[var(--ember-ink)] text-[1.8rem] leading-none w-6 shrink-0">{n}</span>
                    <span>
                      <span className="text-cond-md text-white text-[1.1rem] block">{t}</span>
                      <span className="text-white/70 text-[0.98rem]">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <RegisterForm
                open={open}
                fee={EPTCL_FEE_DOLLARS}
                deadline={EPTCL_DEADLINE_LABEL}
                phone={CONTACT_PHONE}
                phoneHref={phoneHref}
              />
            </div>
          </div>
        </section>

        {/* ── Pay ────────────────────────────────────────────── */}
        <section id="pay" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-14">
          <div className="border border-[var(--color-ember)] bg-[var(--color-ink)] p-6">
            <Label>Already registered?</Label>
            <h2 className="text-cond text-white uppercase mt-1" style={{ fontSize: "clamp(1.6rem,3.5vw,2.2rem)", lineHeight: 1 }}>
              Pay the entry fee
            </h2>
            <p className="text-white/70 text-[0.98rem] mt-2 mb-5">
              ${EPTCL_FEE_DOLLARS} per team, by card or Zelle. Enter your <b className="text-white">team name</b> first: it goes with your payment, so we can match it.
            </p>
            <PayWithTeam />
          </div>
        </section>

        {/* ── Venue & contact ────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-20">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-[var(--color-line-2)] p-5">
              <p className="text-mono text-[0.6rem] text-white/55">Venue</p>
              <p className="text-white text-[1.02rem] mt-1.5">{f.venue}</p>
            </div>
            <div className="border border-[var(--color-line-2)] p-5">
              <p className="text-mono text-[0.6rem] text-white/55">Questions</p>
              <p className="text-white text-[1.02rem] mt-1.5">
                Exton Sports Center · call or text{" "}
                <a href={phoneHref} className="text-[var(--ember-ink)] underline whitespace-nowrap">{CONTACT_PHONE}</a>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
