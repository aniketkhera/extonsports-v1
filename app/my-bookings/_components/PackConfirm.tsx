"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { PackSelection } from "@/lib/my-bookings/session";
import {
  PACK_REFUSALS, PICK_ANOTHER_REFUSALS, fromSiteBook, isBookSuccess, machineOutcome, type BookStatus, type BookView,
  type MachineOffer, type MachineOutcome, type PackClock, type PackRefusalReason, type PackRefusalView,
} from "@/lib/my-bookings/view";
import {
  BALL_MACHINE_COPY, COPY, PACK_COPY, PACK_SIGNIN, ballMachineOffer, ballMachinePaid, ballMachinePayButton,
  ballMachineRedirecting, ballMachineToPay, bookButton, bookMessage, bookedLead, bookedPaidWith, buySportPack,
  cancelThisNote, ofLeft, packFinePrint, packInsideCutoff, payByCard, refusalText, type HallSetup, type RefusalContext,
} from "@/lib/my-bookings/copy";
import { BTN_PRIMARY, BTN_SECONDARY, ERROR, INPUT, LABEL, postJson } from "./ui";
import PhoneText from "./PhoneText";
import { BAR_COMPACT_OVER } from "./PackCard";

/* The terms box, the phone, "Book · use N credits", and what happens after — on
   /my-bookings/pack once the device's session matches and a pack can pay, 2026-10-21
   (owner, 2026-10-20: "let's go with the implentation.."; orangish-app docs/court-packs.md
   §8.1, mock panels 3 and 4).

   The page renders everything above the form on the server and hands it in: `children`
   (the heading, "Booking as …", the slot) and `packCard` (the pack as quoted, and the
   savings). Once the booking lands, this swaps all of it for the booked screen (panel 4),
   so "You're booked" is the page's only headline, as in the mock.

   THIS COMPONENT DECIDES NOTHING. It posts to this site's own /api/my-bookings/pack/book,
   which spends the credit through the platform, and reads the answer through the site's
   allow-list (fromSiteBook). Only 'booked' / 'already' are shown as booked. A doubt
   ('unknown': a timeout after the platform may have committed) sends the guest to My
   bookings, where a booking that landed is listed; it never says "nothing happened".

   The request key came from the server render: pressing again after "try again" sends the
   same key, so the platform books once. Answers that change the ground under the form —
   the slot taken, the slot or terms changed, signed out — hide Book and offer the one way
   on: pick another time, or reload (a fresh quote and a fresh key).

   The selection goes back in the body only as an ECHO: the route books the parked slot,
   and refuses ('changed') if it is no longer the one this page showed.

   Review fixes, 2026-10-21:
   • UI-6 — `insideCutoff` (the page works it out from the parked slot and the club's clock):
     a game under 24 hours away can't be cancelled online, so the fine print and the booked
     screen say "call …" instead of promising the credit back.
   • UI-7 — `clock` is the quote's clock for this pack after this booking (choiceFor). The
     booked screen states a firm "Valid until" only for a STARTED clock (the book answer's
     own clock wins when the platform sends one); otherwise the clock sentence.
   • UI-8 — "try again" and "slow down" say "or pay by card", so they show the card link.

   2026-10-22 (Aniket: pack bookings up to 60 days ahead for a 5-pack, 120 for a 10-pack):
   'too_far_ahead' at Book — the pack that was quoted is no longer usable and the others
   cannot reach the date — says "Pick an earlier date", so it offers "Pick another time", not
   "Pay by card": a card cannot book that far ahead either (view.ts PICK_ANOTHER_REFUSALS).

   2026-10-22, review of the booking horizon: a pack can book a date past the card window (30
   days, copy.ts cardOpenOn), and there "Pay by card" handed the app's form a date it will
   not take by card — the form moved the booking to TODAY at the same start time. The page
   passes `cardUrl` null for such a date, and then nothing here offers or mentions a card:
   no card link, no "or pay by card" in the sentences (refusalText's ctx.card, bookMessage's
   card), and the answers that would have shown the card show "Pick another time" instead
   (beside "Buy a … court pack" where a new pack would fix it). "Try again" keeps Book.

   2026-12-18, the cricket ball machine (orangish-app docs/ball-machine.md). `ballMachine` is
   the page's view.ts machineOffer: null when the guest never asked (then nothing here mentions
   a machine, and the body is what it always was); 'offer' shows "Ball machine: $X, paid by
   card right after you book" and Book sends `ballMachine: true`; 'none_free' says so and Book
   books the lane only. After a booking whose answer carries the machine's Checkout, the booked
   screen shows and the browser goes straight to Stripe (the URL checked by view.ts, never
   rebuilt here); every other way the machine did not come through says "No ball machine was
   free then; your lane is booked." The booking itself is never in doubt because of the machine.

   2026-12-21, field packs (Aniket: "set up the field packs and then put those on the website too
   for bookings"). `setup` is the whole field's setup (copy.ts HALL_SETUP — the app card form's
   box word for word): null for a lane or court slot, and then nothing here changes. For the field
   it shows the steps and a second tick, unticked, under the terms box; Book needs both ticks
   (setup_required otherwise, as the platform answers) and sends `agreeSetup: true`. The booked
   screen names the booking "Field · All three lanes", not the three lanes one by one. */

type Phase = "idle" | "pending" | "booked";

/** Refusals that a new pack would fix (§8.1): they also offer "Buy a … court pack" — when
 *  the page passed a buyUrl, which it does only for a sport on sale (2026-10-22). */
const BUY_FIXES: readonly PackRefusalReason[] = ["no_pack", "wrong_sport", "expired", "used_up", "all_booked"];
/** The slot itself is gone or not bookable online: Book cannot succeed; pick another time. */
const PICK_ANOTHER = ["taken", "started", "no_rate", "club_closed_hours"] as const;
/** The page is out of date: a reload re-quotes and mints a new key. */
const RELOAD = ["changed", "credits_changed", "terms_changed", "signed_out"] as const;
/** Nothing was booked and the slot still stands: paying by card for it is safe (review UI-8). */
const CARD_TOO = ["try_again", "slow_down", "off"] as const;

const TERMS_WORDS = "terms, disclosure and waiver";

function isOneOf<T extends string>(list: readonly T[], v: string): v is T {
  return (list as readonly string[]).includes(v);
}

/**
 * Whether the answer to Book shows "Pay by card $X": a pack refusal, the switch off, or a
 * "try again" / "slow down" whose sentence offers the card (review UI-8). NEVER after a
 * doubt ('unknown'): the booking may have landed, and paying again would book it twice.
 * Never when `card` is false (2026-10-22): the date is past the card window.
 */
export function showsPayByCard(status: BookStatus | null, card = true): boolean {
  return card && status !== null && !isOneOf(PICK_ANOTHER_REFUSALS, status)
    && (isOneOf(PACK_REFUSALS, status) || isOneOf(CARD_TOO, status));
}

/** Whether the answer to Book shows "Pick another time": the slot can't be booked online, or
 *  a pack refusal whose way on is another date (too_far_ahead, 2026-10-22). With `card` false
 *  (2026-10-22, past the card window) also every pack refusal and the switch off — the answers
 *  that hide Book and would have offered the card. Not try_again / slow_down: Book stays. */
export function showsPickAnother(status: BookStatus | null, card = true): boolean {
  if (status === null) return false;
  if (isOneOf(PICK_ANOTHER, status) || isOneOf(PICK_ANOTHER_REFUSALS, status)) return true;
  return !card && (isOneOf(PACK_REFUSALS, status) || status === "off");
}

/** A pack refusal with no details (fromSiteBook keeps only details that check out). */
function bareRefusal(reason: PackRefusalReason): PackRefusalView {
  return { reason, need: null, sports: [], maxCredits: null, creditsLeft: null, creditsTotal: null, lo: null, hi: null, maxDays: null };
}

/**
 * The pack's credits as a bar: one block per credit, the used ones pale (mock panels 3–4).
 *
 * 2026-10-22, the 10-pack: the blocks were a fixed 28 px with no wrap, and ten of them plus
 * their gaps (334 px) overflow the ember card on a 375 px phone (about 307 px inside its
 * padding) — a horizontal scroll. Each block now SHARES the row (flex 1 1 0) up to its old
 * 28 px and no thinner than 10 px, so a 5-pack looks as before and a 10-pack fits.
 *
 * 2026-12-21, the Field 20-pack (review): twenty 10 px blocks and nineteen 6 px gaps are 314 px,
 * past the card's ~307 px on a 375 px phone and ~294 px on a 360 px one. Past 12 credits
 * (BAR_COMPACT_OVER) the blocks may go to 8 px with 4 px gaps — 236 px for twenty — and the row
 * wraps rather than scrolls on anything narrower still. 5- and 10-packs are exactly as before.
 */
export function PackBar({ left, total }: { left: number; total: number }) {
  const n = Math.max(0, Math.min(total, 20));
  const compact = n > BAR_COMPACT_OVER;
  return (
    <div className={`flex flex-wrap ${compact ? "gap-1" : "gap-1.5"} my-2`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          data-bar-credit
          className={`block h-2 flex-1 ${compact ? "min-w-[8px]" : "min-w-[10px]"} max-w-7 ${i < n - left ? "bg-[var(--color-ember)]/30" : "bg-[var(--color-ember)]"}`}
        />
      ))}
    </div>
  );
}

/** "How to use the ball machine" — the club's video (view.ts videoHref: https only), in a new
 *  tab with no referrer and no opener. */
function MachineVideo({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[var(--ember-ink)]">
      {BALL_MACHINE_COPY.video}
    </a>
  );
}

/** Before Book (2026-12-18): what the guest gets with the machine they asked for, or that
 *  there is none free then. Only rendered when they asked (bm=1). */
export function MachineNote({ offer }: { offer: MachineOffer }) {
  if (offer.kind !== "offer") {
    return (
      <p data-ball-machine className="text-white/80 text-[0.92rem] leading-relaxed mt-3">
        {BALL_MACHINE_COPY.noneFreeBefore}
      </p>
    );
  }
  return (
    <div
      data-ball-machine
      className="text-white/80 text-[0.92rem] leading-relaxed mt-3 border-l-2 border-[var(--color-ember)] bg-[var(--color-ember)]/10"
      style={{ padding: "7px 10px" }}
    >
      <p>{ballMachineOffer(offer.cents)}</p>
      {offer.videoUrl && (
        <p className="mt-1">
          <MachineVideo href={offer.videoUrl} />
        </p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-3 border-b border-[var(--legal-line)]">
      <dt className="text-white/55 text-[0.95rem]">{label}</dt>
      <dd className="text-white text-[0.95rem] text-right">{children}</dd>
    </div>
  );
}

/** The booked screen (mock panel 4). Exported for its tests; only PackConfirm renders it. */
export function Booked({
  v,
  email,
  bookAgainUrl,
  clock,
  insideCutoff,
  phone,
  machine = null,
  field = false,
}: {
  v: BookView;
  email: string;
  bookAgainUrl: string;
  clock: PackClock | null; // the quote's, for the pack after this booking
  insideCutoff: boolean;
  phone: string;
  machine?: MachineOutcome | null; // view.ts machineOutcome; null when no machine was asked for (2026-12-18)
  field?: boolean; // the whole field was booked (2026-12-21): one row, "Field · All three lanes"
}) {
  const b = v.booking;
  const p = v.pack;
  // The cancel sheet for THIS series opens from ?cancel= on My bookings (§8.3), the same
  // tokenless link the confirmation email carries. Without the series id, the list itself.
  const cancelHref = b ? `/my-bookings?cancel=${encodeURIComponent(b.seriesId)}` : "/my-bookings";
  // A firm date only for a started clock (review UI-7): a provisional one moves if this game
  // goes, which the pack page had just said. The answer's own clock first, then the quote's.
  const started = (p?.clock ?? clock) === "started";
  const validUntil = started ? (p?.validUntilText ?? null) : null;
  const clockNote = p && !validUntil ? p.clockText : null;
  const notes = [b?.lightsNote ?? null, clockNote].filter((n): n is string => !!n);
  const credits = b?.credits ?? 1;
  return (
    <div role="status" aria-live="polite">
      <div className="w-11 h-11 rounded-full bg-[var(--color-ember)] flex items-center justify-center" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M4 10.5l4 4 8-9" stroke="#000" strokeWidth="2.6" strokeLinecap="square" />
        </svg>
      </div>
      <h1 className="text-cond text-white mt-4 mb-3" style={{ fontSize: "clamp(2.2rem,7vw,3.2rem)", lineHeight: 1 }}>
        {PACK_COPY.bookedTitle}
      </h1>
      <p className="text-white/70 text-[0.98rem] leading-relaxed">{bookedLead(email || null)}</p>

      <dl className="mt-5 border-t border-[var(--legal-line)]">
        {b && field && <Row label={PACK_COPY.rowField}>{PACK_COPY.rowFieldValue}</Row>}
        {b && !field && <Row label={b.courts.length === 1 ? PACK_COPY.rowCourt : PACK_COPY.rowCourts}>{b.courts.join(", ")}</Row>}
        {b && <Row label={PACK_COPY.rowWhen}>{b.whenText}</Row>}
        {b && p && <Row label={PACK_COPY.rowPaidWith}>{bookedPaidWith(p.name, b.credits)}</Row>}
        {p && (
          <Row label={PACK_COPY.rowCreditsLeft}>
            <b>{ofLeft(p.creditsLeft, p.creditsTotal)}</b>
          </Row>
        )}
        {validUntil && <Row label={PACK_COPY.rowValidUntil}>{validUntil}</Row>}
        {machine?.kind === "paid" && <Row label={BALL_MACHINE_COPY.row}>{ballMachinePaid(machine.cents)}</Row>}
        {machine?.kind === "checkout" && <Row label={BALL_MACHINE_COPY.row}>{ballMachineToPay(machine.cents)}</Row>}
      </dl>

      {/* The ball machine (2026-12-18). On 'checkout' the browser is already on its way to Stripe
          (PackConfirm's book()); the link is for a browser that does not go, or a guest who comes
          back. The lane is booked in every case, and the sentence for 'none' says so. */}
      {machine?.kind === "checkout" && (
        <div data-ball-machine className="mt-5">
          <p className="text-white/80 text-[0.95rem] leading-relaxed">{ballMachineRedirecting(machine.cents)}</p>
          <a href={machine.url} className={`${BTN_PRIMARY} inline-block mt-3`}>
            {ballMachinePayButton(machine.cents)}
          </a>
        </div>
      )}
      {machine?.kind === "none" && (
        <p data-ball-machine className="text-white/80 text-[0.95rem] leading-relaxed mt-5">
          {BALL_MACHINE_COPY.noneFreeAfter}
        </p>
      )}
      {machine && machine.kind !== "none" && machine.videoUrl && (
        <p className="text-white/70 text-[0.92rem] leading-relaxed mt-3">
          <MachineVideo href={machine.videoUrl} />
        </p>
      )}

      {/* Only when there is something to say in it (review UI-7): the lights, or the clock. */}
      {notes.length > 0 && (
        <div
          data-booked-note
          className="border border-[var(--color-ember)] bg-[var(--color-ember)]/10 mt-5"
          style={{ padding: "12px 14px" }}
        >
          {p && <PackBar left={p.creditsLeft} total={p.creditsTotal} />}
          {notes.map((n) => (
            <p key={n} className="text-white/80 text-[0.92rem] leading-relaxed">
              {n}
            </p>
          ))}
        </div>
      )}

      <div className="mt-6">
        <a href={bookAgainUrl} className={`${BTN_SECONDARY} inline-block`}>
          {PACK_COPY.bookAgain}
        </a>
      </div>
      {insideCutoff ? (
        <p className="text-white/60 text-[0.9rem] leading-relaxed mt-4">
          <PhoneText text={packInsideCutoff(phone, credits)} phone={phone} />
        </p>
      ) : (
        <p className="text-white/60 text-[0.9rem] leading-relaxed mt-4">
          <Link href={cancelHref} className="underline underline-offset-4 text-[var(--ember-ink)]">
            {PACK_COPY.cancelThis}
          </Link>{" "}
          {cancelThisNote(credits)}
        </p>
      )}
    </div>
  );
}

export default function PackConfirm({
  children,
  packCard,
  sel,
  requestKey,
  termsVersion,
  termsUrl,
  credits,
  email,
  sport,
  cardUrl,
  cardTotalCents,
  pickAnotherUrl,
  bookAgainUrl,
  buyUrl,
  refusalCtx,
  phone,
  insideCutoff,
  clock,
  ballMachine = null,
  setup = null,
}: {
  children: ReactNode; // the heading, "Booking as …" and the slot — true whatever Book answers
  packCard: ReactNode; // the pack as quoted, and the savings — hidden once Book says the pack can't pay
  sel: PackSelection;
  requestKey: string;
  termsVersion: string;
  termsUrl: string; // the platform's booking terms and waiver, kept by view.ts only on its own origin
  credits: number;
  email: string; // masked
  sport: string;
  cardUrl: string | null; // null: the date is past the card window — no card anywhere (2026-10-22)
  cardTotalCents: number;
  pickAnotherUrl: string;
  bookAgainUrl: string;
  buyUrl: string | null; // null while PACKS_LIVE is off — the page decides
  refusalCtx: RefusalContext;
  phone: string; // the club's
  insideCutoff: boolean; // the slot starts within the self-cancel cutoff (review UI-6)
  clock: PackClock | null; // the quote's clock for the pack after this booking (review UI-7)
  ballMachine?: MachineOffer | null; // view.ts machineOffer — null: not asked for, nothing shown or sent (2026-12-18)
  setup?: HallSetup | null; // the whole field's setup (copy.ts hallSetup) — null for a lane or court (2026-12-21)
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<BookView | null>(null);
  const [agree, setAgree] = useState(false);
  const [agreeSetup, setAgreeSetup] = useState(false);
  const [mobile, setMobile] = useState("");

  async function book() {
    if (phase !== "idle") return;
    // The route refuses an unticked box too; saying so here saves a round trip.
    if (!agree) {
      setResult({ status: "terms_required" });
      return;
    }
    // The whole field's setup box (2026-12-21): the platform refuses without it, so does this.
    if (setup && !agreeSetup) {
      setResult({ status: "setup_required" });
      return;
    }
    setResult(null);
    setPhase("pending");
    const r = await postJson("/api/my-bookings/pack/book", {
      sel,
      requestKey,
      agreeTerms: true,
      termsVersion,
      expectCredits: credits,
      phone: mobile.trim() || undefined,
      // Only when this page showed the machine on offer (2026-12-18); otherwise not sent at all.
      ...(ballMachine?.kind === "offer" ? { ballMachine: true } : {}),
      // Only for the whole field, ticked (2026-12-21); otherwise not sent at all.
      ...(setup && agreeSetup ? { agreeSetup: true } : {}),
    });
    const v = fromSiteBook(r.status, r.json);
    setResult(v);
    if (isBookSuccess(v)) {
      setPhase("booked");
      window.scrollTo({ top: 0 });
      // The lane is booked; now the machine's own card payment, straight away (its Checkout and
      // hold last about half an hour). fromSiteBook kept the URL only if it is Stripe's Checkout.
      const m = machineOutcome(ballMachine, v);
      if (m?.kind === "checkout") window.location.assign(m.url);
    } else {
      setPhase("idle");
    }
  }

  if (phase === "booked" && result) {
    return (
      <Booked
        v={result}
        email={email}
        bookAgainUrl={bookAgainUrl}
        clock={clock}
        insideCutoff={insideCutoff}
        phone={phone}
        machine={machineOutcome(ballMachine, result)}
        field={setup !== null}
      />
    );
  }

  // One switch for the card (2026-10-22): the page's cardUrl, so the link and the sentences
  // can never disagree about whether this date can be paid by card.
  const card = cardUrl !== null;
  const status = result?.status ?? null;
  const refused = status !== null && isOneOf(PACK_REFUSALS, status);
  const pickAnother = showsPickAnother(status, card);
  const reload = status !== null && isOneOf(RELOAD, status);
  const unknown = status === "unknown";
  const off = status === "off";
  // Book stays only for answers that left the ground as it was: retry, tick, fix the phone.
  const canBook = !refused && !pickAnother && !reload && !unknown && !off;
  // "Buy a … court pack" for a refusal a new pack would fix — with the card or with Pick another time.
  const buyHref = refused && isOneOf(BUY_FIXES, status ?? "") ? buyUrl : null;

  let message: string | null = null;
  if (result && refused) {
    message = refusalText(result.refusal ?? bareRefusal(result.status as PackRefusalReason), { ...refusalCtx, card });
  } else if (result) {
    message = bookMessage(result, phone, card);
  }
  const quiet = status === "terms_required" || status === "bad_phone" || status === "setup_required";

  const at = PACK_COPY.termsLabel.indexOf(TERMS_WORDS);
  const termsLink = (
    <a href={termsUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-[var(--ember-ink)]">
      {TERMS_WORDS}
    </a>
  );

  return (
    <div>
      {children}
      {/* A pack refusal at Book means the pack changed since the quote (another phone took
          the last credit): the quoted card would contradict the sentence below it. */}
      {!refused && packCard}
      {/* The ball machine the guest asked for (2026-12-18) — hidden with the pack card. */}
      {!refused && ballMachine && <MachineNote offer={ballMachine} />}

      {canBook && (
        <div className="mt-6">
          <label className="flex items-start gap-3 text-white/80 text-[0.95rem] leading-snug cursor-pointer">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                if (status === "terms_required") setResult(null);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ember)]"
            />
            <span>
              {at >= 0 ? (
                <>
                  {PACK_COPY.termsLabel.slice(0, at)}
                  {termsLink}
                  {PACK_COPY.termsLabel.slice(at + TERMS_WORDS.length)}
                </>
              ) : (
                <>
                  {PACK_COPY.termsLabel} ({termsLink})
                </>
              )}
            </span>
          </label>

          {/* The whole field's setup (2026-12-21), the app card form's box word for word: the
              steps, then a tick of its own, unticked. Only for the field. */}
          {setup && (
            <div data-hall-setup className="mt-5 border border-[var(--legal-line)] bg-[var(--legal-surface)]" style={{ padding: "12px 14px" }}>
              <p className="text-white text-[0.95rem] font-semibold">{setup.title}</p>
              <ol className="mt-2 space-y-1 list-decimal pl-5">
                {setup.steps.map((s) => (
                  <li key={s} className="text-white/80 text-[0.92rem] leading-snug">
                    {s}
                  </li>
                ))}
              </ol>
              <label className="mt-3 flex items-start gap-3 text-white/80 text-[0.95rem] leading-snug cursor-pointer">
                <input
                  type="checkbox"
                  name="agreeSetup"
                  checked={agreeSetup}
                  onChange={(e) => {
                    setAgreeSetup(e.target.checked);
                    if (status === "setup_required") setResult(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ember)]"
                />
                <span>{setup.tick}</span>
              </label>
            </div>
          )}

          <div className="mt-5">
            <label htmlFor="pk-phone" className={LABEL}>
              {PACK_COPY.phoneLabel}
            </label>
            <input
              id="pk-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={32}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className={`${INPUT} max-w-[260px]`}
            />
          </div>
        </div>
      )}

      {message && (
        <p className={quiet ? ERROR : "text-white/80 text-[1rem] leading-relaxed mt-5"} role="alert">
          <PhoneText text={message} phone={phone} />
        </p>
      )}

      {canBook && (
        <div className="mt-6">
          <button type="button" className={`${BTN_PRIMARY} w-full sm:w-auto`} disabled={phase === "pending"} onClick={book}>
            {phase === "pending" ? PACK_COPY.booking : bookButton(credits)}
          </button>
          <p className="text-white/60 text-[0.88rem] leading-relaxed mt-3">
            {insideCutoff ? (
              <PhoneText text={packInsideCutoff(phone, credits)} phone={phone} />
            ) : (
              packFinePrint(credits)
            )}
          </p>
        </div>
      )}

      {cardUrl !== null && showsPayByCard(status, card) && (
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={cardUrl} className={BTN_PRIMARY}>
            {payByCard(cardTotalCents)}
          </a>
          {buyHref && (
            <Link href={buyHref} className={BTN_SECONDARY}>
              {buySportPack(sport, refusalCtx.unit === "field" ? "field" : null)}
            </Link>
          )}
        </div>
      )}

      {/* Past the card window a pack refusal shows Pick another time where the card was, and
          keeps "Buy a … court pack" beside it (2026-10-22). With a card, buyHref is always null
          here: too_far_ahead and the slot answers are not BUY_FIXES. */}
      {pickAnother && (
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={pickAnotherUrl} className={`${BTN_PRIMARY} inline-block`}>
            {PACK_COPY.pickAnother}
          </a>
          {buyHref && (
            <Link href={buyHref} className={BTN_SECONDARY}>
              {buySportPack(sport, refusalCtx.unit === "field" ? "field" : null)}
            </Link>
          )}
        </div>
      )}

      {reload && (
        <div className="mt-6">
          <button type="button" className={BTN_PRIMARY} onClick={() => window.location.reload()}>
            {status === "signed_out" ? PACK_SIGNIN.sendCode : COPY.reload}
          </button>
        </div>
      )}

      {/* No "pay by card" after a doubt: the booking may have landed, and paying for the
          same slot again would book it twice. My bookings lists it if it did. */}
      {unknown && (
        <div className="mt-6">
          <Link href="/my-bookings" className={`${BTN_SECONDARY} inline-block`}>
            {COPY.title}
          </Link>
        </div>
      )}
    </div>
  );
}
