import type { Metadata } from "next";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import RegisterForm from "./RegisterForm";
import {
  EPTCL_DEADLINE_LABEL, EPTCL_FACTS, EPTCL_FEE_DOLLARS, EPTCL_NAME, EPTCL_PATH, EPTCL_TEAMS,
  eptclPayUrl, registrationOpen,
} from "@/lib/eptcl";
import { CONTACT_PHONE, CONTACT_PHONE_E164 } from "@/lib/legal";

// www.extonsports.com/eptcl — the Exton Premier Tennis Cricket League 2027: the details, a
// sign-up form and the pay link. 2026-12-09 (Aniket). Every fact is lib/eptcl.ts's, which
// carries the 2027 flyer's (v7); the form posts to /api/eptcl/register.
//
// Contact is Exton Sports only (Aniket, 9 Dec: "just Exton Sports"). Payment is the club's
// own pay page, prefilled; the draw is the image generated from the schedule spreadsheet
// (public/eptcl/, with the full-size PDF beside it).
//
// Rebuilt at most hourly, like the home page, so the form switches to "closed" within the
// hour after the deadline; the route enforces the deadline to the second regardless.

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: `${EPTCL_NAME} · Exton Sports Center` },
  description:
    "20-team indoor tennis-ball cricket league at Exton Sports Center, PA. Weekends from January 16, 2027, finals March 20–21. Every match streamed live. $800 per team, register by December 31, 2026.",
  alternates: { canonical: EPTCL_PATH },
  openGraph: {
    title: EPTCL_NAME,
    description: "20 teams · 97 matches · every match streamed live · $800 per team · register by December 31, 2026.",
    url: `https://www.extonsports.com${EPTCL_PATH}`,
    images: [{ url: "/eptcl/eptcl-2027-draw.webp", width: 2400, height: 1553, alt: "EPTCL 2027 draw" }],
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
  const payUrl = eptclPayUrl();
  const phoneHref = `tel:${CONTACT_PHONE_E164}`;
  const f = EPTCL_FACTS;

  return (
    <div className="relative">
      <Nav />
      <main className="bg-[var(--color-void)]">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pt-28 sm:pt-32 pb-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_320px] items-end">
            <div>
              <span className="inline-block bg-[var(--color-ember)] text-black text-mono text-[0.66rem] px-3 py-1.5">
                {EPTCL_TEAMS}-team indoor championship · 2027
              </span>
              <h1 className="text-cond text-white uppercase mt-5" style={{ fontSize: "clamp(2.8rem,8.5vw,5.6rem)", lineHeight: 0.9 }}>
                Exton Premier
                <br />
                Tennis Cricket
                <br />
                <span className="text-[var(--ember-ink)]">League 2027</span>
              </h1>
              <p className="text-white/75 text-[1.1rem] leading-relaxed mt-6 max-w-[600px]">
                Tennis-ball cricket on our <b className="text-white">3 indoor cricket lanes</b>. Weekends from{" "}
                <b className="text-white">1:00 PM</b>, starting <b className="text-white">January 16, 2027</b>, with finals on{" "}
                <b className="text-white">March 20–21</b>.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <a href="#register" className="inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.75rem] transition-colors">
                  <span className="inline-block px-6 py-3.5">Register your team</span>
                </a>
                <a href={payUrl} target="_blank" rel="noreferrer" className="inline-block border border-[var(--color-ember)]/60 hover:border-[var(--color-ember)] text-[var(--ember-ink)] text-mono text-[0.75rem] transition-colors">
                  <span className="inline-block px-6 py-3.5">Pay the entry fee</span>
                </a>
              </div>
            </div>
            <div className="border-2 border-[var(--color-ember)] bg-[var(--color-ink)] p-6 text-center">
              <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Entry fee</p>
              <p className="text-cond text-white" style={{ fontSize: "4.2rem", lineHeight: 1 }}>${EPTCL_FEE_DOLLARS}</p>
              <p className="text-white/70 text-[0.95rem]">per team</p>
              <div className="border-t border-[var(--color-ember)]/40 my-4" />
              <p className="text-mono text-[0.58rem] text-white/55">Registration deadline</p>
              <p className="text-cond text-white uppercase text-[1.35rem] mt-1">{EPTCL_DEADLINE_LABEL}</p>
            </div>
          </div>
        </section>

        {/* ── Live stream ─────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-10">
          <div className="border border-[#FF4B4B]/40 border-l-4 border-l-[#FF4B4B] bg-[var(--color-ink)] p-6 grid gap-6 md:grid-cols-[280px_1fr] items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-[#FF4B4B] text-white text-mono text-[0.6rem] px-2.5 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden /> Live
              </span>
              <h2 className="text-cond text-white uppercase mt-3" style={{ fontSize: "clamp(1.8rem,4vw,2.4rem)", lineHeight: 0.95 }}>
                Every match
                <br />
                streamed live
              </h2>
              <p className="text-white/65 text-[0.95rem] mt-2">All 97 matches, streamed live from the turf.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {f.stream.map((s) => (
                <div key={s.title} className="border border-[var(--color-line-2)] p-4">
                  <p className="text-cond-md text-white text-[1.1rem]">{s.title}</p>
                  <p className="text-white/65 text-[0.9rem] mt-1">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── The turf ────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-10">
          <div className="border border-[var(--color-line-2)] bg-[var(--color-ink)] grid sm:grid-cols-[200px_repeat(3,1fr)]">
            <div className="p-5 sm:border-r border-b sm:border-b-0 border-[var(--color-line-2)] flex flex-col justify-center">
              <p className="text-mono text-[0.62rem] text-[var(--color-green)]">The turf</p>
              <p className="text-cond-md text-white text-[1.2rem] mt-1">Indoor cricket turf</p>
            </div>
            {f.turf.map((t, i) => (
              <div key={t.label} className={`p-5 ${i < 2 ? "sm:border-r border-b sm:border-b-0" : ""} border-[var(--color-line-2)]`}>
                <p className="text-cond text-white uppercase" style={{ fontSize: "2.8rem", lineHeight: 1 }}>
                  {t.value}
                  <span className="text-[var(--ember-ink)] text-[1.3rem] ml-1.5">{t.unit}</span>
                </p>
                <p className="text-mono text-[0.6rem] text-white/60 mt-2">{t.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Format, rules, tiers, schedule ─────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-14">
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Tournament format" items={f.format} />
            <Card title="Guaranteed games & rules" items={f.rules} />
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
          </div>
        </section>

        {/* ── The draw ────────────────────────────────────────── */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-14" aria-labelledby="eptcl-draw">
          <Label>Road to the finals</Label>
          <H2 id="eptcl-draw">The draw</H2>
          <p className="text-white/70 text-[1rem] mt-3 max-w-[720px]">
            Four groups of five play a double round-robin. Where you finish decides your bracket: 1st and 2nd
            go to the Cup, 3rd and 4th to the Plate, 5th to the Bowl. Team names go into the seeds after
            registration closes.
          </p>
          <a href="/eptcl/eptcl-2027-draw.pdf" target="_blank" rel="noreferrer" className="block mt-6 border border-[var(--color-line-2)] hover:border-[var(--color-ember)] transition-colors" aria-label="Open the full-size draw (PDF)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/eptcl/eptcl-2027-draw.webp"
              width={2400}
              height={1553}
              alt="EPTCL 2027 draw: groups A to D, then the Cup, Plate and Bowl brackets with match numbers, dates and times, and the 10-weekend season."
              className="w-full h-auto block"
              loading="lazy"
            />
          </a>
          <p className="text-white/50 text-[0.85rem] mt-2">
            <a href="/eptcl/eptcl-2027-draw.pdf" target="_blank" rel="noreferrer" className="underline hover:text-white/80">Open the full-size draw (PDF)</a>
          </p>
        </section>

        {/* ── Register ───────────────────────────────────────── */}
        <section id="register" className="scroll-mt-24 mx-auto max-w-[1180px] px-5 sm:px-8 pb-14">
          <div className="grid gap-10 lg:grid-cols-[1fr_440px]">
            <div>
              <Label>Sign up</Label>
              <H2>Register your team</H2>
              <ol className="mt-5 space-y-4">
                {[
                  ["1", "Register", "Your team name and one primary contact: name, email and phone."],
                  ["2", "Pay $" + EPTCL_FEE_DOLLARS, `By ${EPTCL_DEADLINE_LABEL}, by Zelle or card, with no fee. We email you the payment link.`],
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
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 pb-14">
          <div className="border border-[var(--color-ember)] bg-[var(--color-ink)] p-6 grid gap-5 md:grid-cols-[1fr_auto] items-center">
            <div>
              <Label>Already registered?</Label>
              <h2 className="text-cond text-white uppercase mt-1" style={{ fontSize: "clamp(1.6rem,3.5vw,2.2rem)", lineHeight: 1 }}>
                Pay the entry fee
              </h2>
              <p className="text-white/70 text-[0.98rem] mt-2">
                ${EPTCL_FEE_DOLLARS} per team, by Zelle or card, with no fee. Put your <b className="text-white">team name</b> in the note so we can match your payment.
              </p>
            </div>
            <a href={payUrl} target="_blank" rel="noreferrer" className="inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.78rem] transition-colors text-center">
              <span className="inline-block px-7 py-3.5">Pay ${EPTCL_FEE_DOLLARS}</span>
            </a>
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
                <a href={phoneHref} className="text-[var(--ember-ink)] underline">{CONTACT_PHONE}</a>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
