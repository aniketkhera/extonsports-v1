import type { Metadata } from "next";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import RegisterForm from "./RegisterForm";
import { CONTACT_PHONE, CONTACT_PHONE_E164, FACILITY_ADDRESS_LINE } from "@/lib/legal";
import {
  SOP, SOP_FLYER, SQUASH_OPEN_PLAY_PATH, SQUASH_OPEN_PLAY_PROGRAMME, cleanEvenings, type Evening,
} from "@/lib/squash-open-play";

// www.extonsports.com/squashopenplay — squash open play at Exton: the details and a registration form.
// 2026-12-22 (Aniket: "create a page - extonsports.com/squashopenplay - where people can register with
// their email id and/or phone"). Every fact is lib/squash-open-play.ts's, which carries the flyer's.
//
// The evenings come from the platform (GET /api/public/open-play), read here on the server so the
// club's ids stay server-side and one answer is shared; the page is rebuilt at most every minute, so a
// cancelled evening drops off within one. If the platform cannot be read, the form says so and gives
// the phone number instead: a registration page must never offer evenings it cannot file.

export const revalidate = 60;

const API_BASE = (process.env.ORANGISH_API_BASE || "https://app.orangish.io").replace(/\/$/, "");

async function loadEvenings(): Promise<Evening[] | null> {
  try {
    const res = await fetch(`${API_BASE}/api/public/open-play?programme=${SQUASH_OPEN_PLAY_PROGRAMME}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return null;
    return cleanEvenings(await res.json());
  } catch {
    return null;
  }
}

const SHARE_IMAGE = { url: SOP_FLYER.share, width: 1200, height: 630, alt: "Squash Open Play at Exton Sports Center" };
const SHARE_DESCRIPTION = `${SOP.days}, ${SOP.time}, from ${SOP.startsLabel}. Free for the first 3 weeks, then $${SOP.feeDollars} per player per day. Registration required.`;

export const metadata: Metadata = {
  title: { absolute: `${SOP.title} · Exton Sports Center` },
  description: `Squash open play in Exton, PA: ${SOP.days}, ${SOP.time}, from ${SOP.startsLabel}. Free ${SOP.freeLabel}, then $${SOP.feeDollars} per player per day. Two squash ball machines on site. Register online.`,
  alternates: { canonical: SQUASH_OPEN_PLAY_PATH },
  // openGraph and twitter IN FULL: Next merges metadata shallowly (see app/epl/page.tsx).
  openGraph: {
    title: `${SOP.title} · Exton Sports Center`,
    description: SHARE_DESCRIPTION,
    url: `https://www.extonsports.com${SQUASH_OPEN_PLAY_PATH}`,
    siteName: "Exton Sports Center",
    type: "website",
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SOP.title} · Exton Sports Center`,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border border-[var(--color-line-2)] border-t-2 border-t-[var(--color-ember)] bg-[var(--color-ink)] p-5">
      <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">{label}</p>
      <div className="mt-2 text-white/80 text-[0.98rem] leading-snug">{children}</div>
    </div>
  );
}

export default async function SquashOpenPlayPage() {
  const evenings = await loadEvenings();
  const phoneHref = `tel:${CONTACT_PHONE_E164}`;

  return (
    <div className="relative">
      <Nav />
      <main className="bg-[var(--color-void)]">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pt-28 sm:pt-32 pb-10">
          <div className="grid gap-10 lg:grid-cols-[1fr_320px] items-end">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-block bg-[var(--color-ember)] text-black text-mono text-[0.66rem] px-3 py-1.5">Free for 3 weeks</span>
                <span className="inline-block border border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.66rem] px-3 py-1.5">Starts {SOP.startsLabel}</span>
              </div>
              <h1 className="text-cond text-white uppercase mt-5 text-[clamp(3rem,13vw,6.6rem)]" style={{ lineHeight: 0.9 }}>
                Squash <br />
                <span className="text-[var(--ember-ink)]">Open Play</span>
              </h1>
              <p className="text-white/75 text-[1.1rem] leading-relaxed mt-6 max-w-[600px]">
                Every <b className="text-white">{SOP.days}</b> evening, <b className="text-white whitespace-nowrap">{SOP.time}</b>, on our all-glass courts at Exton.{" "}
                <b className="text-white">Registration is required.</b>
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <a href="#register" className="inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.75rem] px-6 py-3.5 transition-colors">
                  Register
                </a>
                <a href="#flyer" className="inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.75rem] px-6 py-3.5 transition-colors">
                  The flyer
                </a>
              </div>
            </div>
            <div className="border-2 border-[var(--color-ember)] bg-[var(--color-ink)] p-6">
              <p className="text-mono text-[0.62rem] text-[var(--color-green-hi)]">First 3 weeks · {SOP.freeLabel}</p>
              <p className="text-cond text-[var(--color-green-hi)] uppercase" style={{ fontSize: "3.6rem", lineHeight: 1 }}>Free</p>
              <div className="border-t border-[var(--color-line-2)] mt-4 pt-4">
                <p className="text-mono text-[0.62rem] text-white/60">From {SOP.feeFromLabel}</p>
                <p className="text-white">
                  <span className="text-cond" style={{ fontSize: "3rem", lineHeight: 1 }}>${SOP.feeDollars}</span>{" "}
                  <span className="text-white/75">per player, per day</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-10">
            <Fact label="When">
              <b className="text-white">{SOP.daysShort.join(" · ")}</b>
              <br />{SOP.time}
            </Fact>
            <Fact label="Ball machines">
              <b className="text-white">{SOP.machines} squash ball machines</b> on site for practice
            </Fact>
            <Fact label="Bring">
              {SOP.bring.map((b) => <span key={b} className="block">{b}</span>)}
            </Fact>
            <Fact label="Where">
              Exton Sports Center
              <br />
              <span className="text-white/65 text-[0.9rem]">{FACILITY_ADDRESS_LINE}</span>
            </Fact>
          </div>
        </section>

        {/* ── Register ─────────────────────────────────────────── */}
        <section id="register" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 py-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div>
              <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Registration required</p>
              <h2 className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 0.98 }}>Register</h2>
              <p className="text-white/70 text-[1rem] leading-relaxed mt-3 mb-6 max-w-[620px]">
                Pick the evenings you&rsquo;re coming and tell us how to reach you. Register once for each evening.
              </p>
              <RegisterForm evenings={evenings} phone={CONTACT_PHONE} phoneHref={phoneHref} />
            </div>
            <aside className="lg:pt-[5.4rem]">
              <div className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-5">
                <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Or by text</p>
                <p className="text-white/80 text-[0.95rem] leading-relaxed mt-2">
                  Text{" "}
                  <a href={`sms:${CONTACT_PHONE_E164}`} className="text-[var(--ember-ink)] underline whitespace-nowrap">{CONTACT_PHONE}</a>{" "}
                  your name and the evening you&rsquo;re coming.
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* ── Flyer ────────────────────────────────────────────── */}
        <section id="flyer" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 py-10 pb-20">
          <p className="text-mono text-[0.66rem] text-[var(--ember-ink)]">Share it</p>
          <h2 className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 0.98 }}>The flyer</h2>
          <div className="grid gap-6 md:grid-cols-[minmax(0,420px)_1fr] items-start mt-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SOP_FLYER.png} width={1080} height={1350} alt="Squash Open Play flyer: Mon, Wed and Fri, 6:30 to 8:30 PM, from January 11" className="w-full h-auto border border-[var(--color-line-2)]" />
            <div className="flex flex-wrap gap-3">
              <a href={SOP_FLYER.png} download className="inline-block border-2 border-[var(--color-line-2)] hover:border-[var(--color-ember)] text-white hover:text-[var(--ember-ink)] bg-[var(--color-ink)] text-mono text-[0.72rem] px-5 py-3 transition-colors">
                Picture for WhatsApp
              </a>
              <a href={SOP_FLYER.pdf} download className="inline-block border-2 border-[var(--color-line-2)] hover:border-[var(--color-ember)] text-white hover:text-[var(--ember-ink)] bg-[var(--color-ink)] text-mono text-[0.72rem] px-5 py-3 transition-colors">
                Print (PDF)
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
