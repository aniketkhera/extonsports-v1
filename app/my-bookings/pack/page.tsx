import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { readDeviceToken, readPackSelection } from "@/lib/my-bookings/session-server";
import { packOffers, packQuote } from "@/lib/my-bookings/platform";
import { clientIpOf } from "@/lib/my-bookings/guard";
import { mintRequestKey, type PackSelection } from "@/lib/my-bookings/session";
import {
  PICK_ANOTHER_REFUSALS, machineOffer, type PackChoice, type PackClock, type PackRefusalReason, type PackView, type QuoteSlot,
} from "@/lib/my-bookings/view";
import {
  DEFAULT_CUTOFF_HOURS, FALLBACK_PHONE, PACK_COPY, PACK_SIGNIN, bookMessage, bookingAs, buySportPack, cardOpenOn,
  hallSetup, packLine, payByCard, refusalText, savesLine, slotSummary, type RefusalContext,
} from "@/lib/my-bookings/copy";
import { PACKS_LIVE, bookByCardUrl, bookWithPackUrl, packBuyUrl } from "@/lib/booking";
import { clubDate, startsWithinHours } from "@/lib/opening";
import RequestPanel from "../_components/RequestPanel";
import NotYou from "../_components/NotYou";
import PhoneText from "../_components/PhoneText";
import PackConfirm, { PackBar } from "../_components/PackConfirm";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_TEXT } from "../_components/ui";

// extonsports.com/my-bookings/pack — book the slot the app's form handed over with a court
// pack, 2026-10-21. Owner, 2026-10-20: "let's go with the implentation.."; the screens are
// orangish-app docs/court-packs.md §8.1 (mock panels 2–4), word for word from
// lib/my-bookings/copy.ts.
//
// WHY HERE AND NOT IN THE APP'S FORM (§0): the remembered device is this site's host-only
// cookie, which the app cannot read, and a second sign-in on the app was ruled out. So the
// form's "Continue with my court pack" goes to /my-bookings/pack/start, which parks the
// slot, and lands here. (Aniket, 2026-10-22: credits are spent only through that form and
// this site at launch — not the member app.)
//
// ONE URL, every state, decided on the server from two cookies and one quote:
//   no parked slot              → "Pick a time first." [Book a court] (the form, pack mode)
//   quote 'off' (flag off)      → "Booking with a court pack isn't available…" + pay by card
//   quote unreachable / no relay→ "We couldn't reach the booking system…" + pay by card
//   slotProblem                 → the platform's sentence + [Pick another time]
//   session 'none'              → the slot, then the email → code sign-in (RequestPanel),
//                                 which comes back HERE; [Pay by card instead]
//   'match' + choice            → "Booking as a•••@… on this phone · Not you?", the pack
//                                 card, the savings, the terms box and Book (PackConfirm)
//   'match' + refusal           → why this pack can't pay, + pay by card / buy a pack
//
// ⛔ NOTHING BEFORE 'match' SAYS WHETHER AN ADDRESS HOLDS A PACK (owner, 2026-10-18). The
// 'none' screen shows the SLOT only, and the sign-in's sentences are PACK_SIGNIN's, the same
// for every address. lib/my-bookings/view.ts toQuote drops packs, email, choice and refusal
// from any answer that is not 'match', whatever the platform sent.
//
// THE REQUEST KEY is minted here, once per render (mintRequestKey), and goes into the form:
// a second press, or a retry after "try again", carries the same key and books once. A
// reload makes a new one — after "this booking changed", that is the point.
//
// Links: "Pay by card" and "Pick another time" leave for the app's form — on purpose (§0;
// the form owns prices and live availability) — and are built in lib/booking.ts from the
// slot this site checked, never from a URL the platform sent. "Buy a … court pack" goes to
// this site's /court-packs, and only while PACKS_LIVE is on: the buy pages deploy unlinked
// (§12). 2026-10-22 (Aniket: squash packs are no longer sold, squash courts remain): only
// for a sport the live offers list sells (lib/booking.ts packBuyUrl), so a squash slot that
// reaches this page by a stale link is never walked to a page with no squash pack on it —
// it gets "Pay by card". The offers are asked for alongside the quote, never after it.
//
// THE CARD WINDOW, 2026-10-22 (review of the booking horizon). A pack books up to 60 or 120
// days ahead; a card only 30 (copy.ts CARD_WINDOW_DAYS). Every "Pay by card" above — and the
// summary's "By card $X", the savings line and every ", or pay by card" — is offered ONLY
// for a date the app's form can book by card (copy.ts cardOpenOn, from the club-local today).
// Past it the card link handed the form a date it would not take by card, and the form moved
// the booking to TODAY at the same start time. So a later date gets "Pick another time" (the
// form in pack mode, with this slot) where the card link was, and sentences without the card.
//
// THE BALL MACHINE, 2026-12-18 (orangish-app docs/ball-machine.md). When the app's link carried
// bm=1 (the guest ticked "Add a ball machine" on a cricket booking), the Book screen says
// "Ball machine: $X, paid by card right after you book" (and links the how-to video when the
// club has one) — but only when the quote offers one free then; otherwise "No ball machine is
// free then; this books your lane only", and Book does not ask for one (view.ts machineOffer).
// Without bm=1 nothing about a machine is shown or sent, whatever the quote carries. After
// Book, PackConfirm sends the guest to the machine's Stripe Checkout, or says plainly that no
// machine was free and the lane is booked.
//
// FIELD PACKS, 2026-12-21 (Aniket: "set up the field packs and then put those on the website too
// for bookings"). The app form hands over the whole field like any slot — s = the field's own id —
// and only the quote says it is the field (view.ts toSlot: unit 'field', hallKey 'field', one
// credit an hour). Then: the summary reads "The whole field (all three lanes), …"; Book needs the
// field's setup tick as well as the terms (copy.ts HALL_SETUP, the app card form's words) and sends
// agreeSetup; and every link back to the app's form — Pay by card, Pick another time, Book again —
// opens it on the field (sport_id=hall:field, lib/booking.ts), since the form does not know the
// field by its id. A slot problem ("Part of the hall is booked then.") has no slot, but its answer
// still names the hall (view.ts quoteHall: its hallKey, or the form choice in its own card link),
// so Pick another time opens the field there too (review, 2026-12-21: it opened the form's first
// sport with three courts). Before a quote (the platform off or out of reach) nothing here knows
// it is the field, and those two links carry the id as they always did — there only the app's form
// can map a hall's id to its own choice (orangish-app app/book-court/[slug]/page.tsx).

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Book with my court pack · Exton Sports Center" },
};

/** Refusals that a new pack would fix, so they also offer "Buy a … court pack" (§8.1). */
const BUY_FIXES: ReadonlySet<PackRefusalReason> = new Set(["no_pack", "wrong_sport", "expired", "used_up", "all_booked"]);

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-cond text-white mb-5" style={{ fontSize: "clamp(2.2rem,7vw,3.2rem)", lineHeight: 1 }}>
      {children}
    </h1>
  );
}

/** The summary box: "2 badminton courts, 6:00 PM–7:00 PM, Sun, Oct 25 · 2 credits · By card $90.00" —
 *  the time in the app form's own words, from the parked slot (review UI-5, copy.ts slotSummary).
 *  No "By card" price for a date past the card window (`card`, 2026-10-22). */
function SlotBox({ slot, sel, card }: { slot: QuoteSlot; sel: PackSelection; card: boolean }) {
  return (
    <div className="border border-[var(--legal-line)] bg-[var(--legal-surface)]" style={{ padding: "16px clamp(14px,4vw,18px)" }}>
      <p className="text-white text-[1rem] leading-snug">{slotSummary(slot, sel, card)}</p>
    </div>
  );
}

/** "Pick another time": back to the app's form in pack mode with this slot, where the guest
 *  moves the date or time (lib/booking.ts bookWithPackUrl — never a URL the platform sent). The
 *  whole field's slot (2026-12-21) opens the form on the field: `hallKey` from the quote. */
function PickAnother({ sel, className, hallKey = null }: { sel: PackSelection; className: string; hallKey?: string | null }) {
  return (
    <a href={bookWithPackUrl(sel.sportId, sel, hallKey)} className={className}>
      {PACK_COPY.pickAnother}
    </a>
  );
}

/**
 * The pack this booking would draw from (mock panel 3: "3 of 5 left", then "Book · use 1
 * credit"). The COUNT is as it stands now — the quote's `choice` carries it after this
 * booking. The two sentences are the platform's, written for the pack AFTER this booking
 * (choiceFor), and the clock that decides how they are put together — "valid until Dec 17
 * (…)" for 'started', the clock sentence alone otherwise — is `choice.clock`.
 *
 * A platform that sends no clock (integration, 2026-10-21): after a booking a pack's clock
 * is never 'not_started' (the booking itself is a live game, design §3) — it is 'started'
 * only if a game was already played, which the current cards say. So: 'started' when every
 * card that could be this pack says so, otherwise 'provisional'. The first cut matched one
 * card by its valid-until date and read any date as 'started'; a fresh pack's date moves
 * when it is first booked, so that printed "valid until Dec 24 (Your 60 days start at your
 * first game…)".
 */
function choiceNow(choice: PackChoice, packs: PackView[], credits: number): { left: number; clock: PackClock } {
  const left = Math.min(choice.creditsLeftAfter + credits, choice.creditsTotal);
  if (choice.clock) return { left, clock: choice.clock };
  const cards = packs.filter(
    (p) => p.name === choice.packName && p.creditsTotal === choice.creditsTotal && p.creditsLeft === left,
  );
  const started = cards.length > 0 && cards.every((p) => p.clock === "started");
  return { left, clock: started ? "started" : "provisional" };
}

function PackCard({ choice, now }: { choice: PackChoice; now: { left: number; clock: PackClock } }) {
  return (
    <div className="border border-[var(--color-ember)] bg-[var(--color-ember)]/10 mt-4" style={{ padding: "12px 14px" }}>
      <p className="text-cond text-white text-[1.1rem] uppercase tracking-wide">{choice.packName}</p>
      <PackBar left={now.left} total={choice.creditsTotal} />
      <p className="text-white/80 text-[0.92rem] leading-relaxed">
        {packLine({
          creditsLeft: now.left,
          creditsTotal: choice.creditsTotal,
          clock: now.clock,
          validUntilText: choice.validUntilText,
          clockText: choice.clockText,
        })}
      </p>
    </div>
  );
}

/** "Booking as a•••@example.com on this phone · Not you?" — Not you? reloads THIS page signed out. */
function BookingAs({ email }: { email: string }) {
  return (
    <p className="text-white/70 text-[0.95rem] leading-relaxed mb-5">
      {bookingAs(email)} · <NotYou variant="pack" next="/my-bookings/pack" />
    </p>
  );
}

function Problem({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <>
      <p className="text-white/80 text-[1rem] leading-relaxed" role="alert">
        <PhoneText text={text} phone={FALLBACK_PHONE} />
      </p>
      {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
    </>
  );
}

export default async function PackPage() {
  const sel = await readPackSelection();
  if (!sel) {
    return (
      <>
        <Heading>{PACK_COPY.title}</Heading>
        <p className="text-white/80 text-[1rem] leading-relaxed">{PACK_COPY.pickFirst}</p>
        <a href={bookWithPackUrl()} className={`${BTN_PRIMARY} inline-block mt-6`}>
          {PACK_COPY.bookACourt}
        </a>
      </>
    );
  }

  const token = await readDeviceToken();
  const ip = clientIpOf(await headers());
  const [r, sale] = await Promise.all([packQuote(sel, ip, token), PACKS_LIVE ? packOffers(ip) : null]);
  // sel.sportId is a checked uuid (session.ts); the buy page reads ?sport= to pre-select it.
  // null unless that sport has a pack on sale right now (see the header).
  const buyUrl = PACKS_LIVE ? packBuyUrl(sel.sportId, sale?.kind === "ok" ? sale.view.offers : null) : null;
  // The card window (see the header): may this date be booked by card at all?
  const today = clubDate(new Date());
  const card = cardOpenOn(sel.date, today);
  const unreachable = card ? PACK_COPY.unreachable : PACK_COPY.unreachableNoCard;

  if (r.kind !== "ok") {
    const text = r.kind === "off"
      ? bookMessage({ status: "off" }, FALLBACK_PHONE, card)
      : unreachable;
    return (
      <>
        <Heading>{PACK_COPY.title}</Heading>
        <Problem text={text}>
          {card ? (
            <a href={bookByCardUrl(sel)} className={BTN_PRIMARY}>
              {PACK_SIGNIN.payByCardInstead}
            </a>
          ) : (
            <PickAnother sel={sel} className={BTN_PRIMARY} />
          )}
        </Problem>
      </>
    );
  }

  const view = r.view;
  if (view.slotProblem || !view.slot) {
    // "Part of the hall is booked then." and the like (2026-12-21, review): no slot, but the answer
    // may still say it is the field (view.ts quoteHall), so Pick another time opens the form on the
    // field rather than on its first sport.
    return (
      <>
        <Heading>{PACK_COPY.title}</Heading>
        <Problem text={view.slotProblem?.message ?? unreachable}>
          <PickAnother sel={sel} hallKey={view.hallKey ?? null} className={BTN_PRIMARY} />
        </Problem>
      </>
    );
  }
  const slot = view.slot;
  // The whole field (2026-12-21): its key, and the setup the guest ticks before Book. view.ts
  // takes a hall's slot only for a hall copy.ts has setup words for (PACK_HALLS / HALL_SETUP).
  const hallKey = slot.hallKey ?? null;
  const setup = hallSetup(hallKey);
  if (hallKey && !setup) {
    // Belt and braces: a hall with no setup words is never booked from here (no Book without them).
    return (
      <>
        <Heading>{PACK_COPY.title}</Heading>
        <Problem text={unreachable}>
          <PickAnother sel={sel} hallKey={hallKey} className={BTN_PRIMARY} />
        </Problem>
      </>
    );
  }

  if (view.session === "none") {
    // Past the card window there is no "Pay by card instead"; the other way on is another
    // time (2026-10-22). Nothing here depends on a pack, so it says nothing about one.
    return (
      <>
        <Heading>{PACK_COPY.title}</Heading>
        <SlotBox slot={slot} sel={sel} card={card} />
        <div className="mt-8">
          <RequestPanel variant="pack" next="/my-bookings/pack" buyHref={buyUrl} />
        </div>
        <div className="mt-8">
          {card ? (
            <a href={view.cardUrl} className={BTN_TEXT}>
              {PACK_SIGNIN.payByCardInstead}
            </a>
          ) : (
            <PickAnother sel={sel} hallKey={hallKey} className={BTN_TEXT} />
          )}
        </div>
      </>
    );
  }

  // 'match' from here on: the inbox is proved, so the page may say what the pack can do.
  const email = view.email ?? "";
  const ctx: RefusalContext = {
    sport: slot.sport,
    unit: slot.unit,
    need: slot.credits,
    email: view.email,
    phone: FALLBACK_PHONE,
    date: sel.date,
    today,
    card,
  };

  if (view.session === "match" && view.choice) {
    // "This hour is $45.00 by card — …" prices a card booking; none past the card window.
    const saves = card ? savesLine(slot) : null;
    const now = choiceNow(view.choice, view.packs, slot.credits);
    // Review UI-6: a game under 24 real hours away can't be cancelled online, so the fine
    // print and the booked screen say "call" instead of promising the credit back.
    const insideCutoff = startsWithinHours(sel.date, sel.startTime, DEFAULT_CUTOFF_HOURS);
    return (
      <PackConfirm
        sel={sel}
        requestKey={mintRequestKey()}
        termsVersion={view.terms.version}
        termsUrl={view.terms.url}
        credits={slot.credits}
        email={email}
        sport={slot.sport}
        cardUrl={card ? view.cardUrl : null}
        cardTotalCents={slot.cardTotalCents}
        pickAnotherUrl={bookWithPackUrl(sel.sportId, sel, hallKey)}
        bookAgainUrl={bookWithPackUrl(sel.sportId, null, hallKey)}
        buyUrl={buyUrl}
        refusalCtx={ctx}
        phone={FALLBACK_PHONE}
        insideCutoff={insideCutoff}
        clock={now.clock}
        // Never for the whole field (2026-12-21): the machine is a lane's, and a hall never has one
        // (orangish-app ballMachineQualifies) — so a stray bm=1 says nothing about a "lane" here.
        ballMachine={machineOffer(sel.ballMachine === true && !hallKey, view.ballMachine)}
        setup={setup}
        packCard={
          <>
            <PackCard choice={view.choice} now={now} />
            {saves && (
              <p
                className="text-white/80 text-[0.92rem] leading-relaxed mt-3 border-l-2 border-[var(--color-green)] bg-[var(--color-green)]/10"
                style={{ padding: "7px 10px" }}
              >
                {saves}
              </p>
            )}
          </>
        }
      >
        <Heading>{PACK_COPY.title}</Heading>
        <BookingAs email={email} />
        <SlotBox slot={slot} sel={sel} card={card} />
      </PackConfirm>
    );
  }

  // 'match' with a refusal (toQuote guarantees one of choice / refusal when there is a slot).
  // 'too_far_ahead' (2026-10-22, Aniket: pack bookings up to 60 days ahead for a 5-pack, 120
  // for a 10-pack) says "Pick an earlier date", so its button is Pick another time — the app
  // form with this slot, where the guest moves the date — and not Pay by card: a date past
  // the pack's horizon is past the card's 30 days as well (view.ts PICK_ANOTHER_REFUSALS).
  // Every other refusal on a date past the card window (2026-10-22, the header's "card
  // window") gets Pick another time too, and its sentence drops ", or pay by card" (ctx.card).
  const refusal = view.refusal;
  const pickAnother = !card || (refusal !== null && PICK_ANOTHER_REFUSALS.includes(refusal.reason));
  return (
    <>
      <Heading>{PACK_COPY.title}</Heading>
      <BookingAs email={email} />
      <SlotBox slot={slot} sel={sel} card={card} />
      <div className="mt-6">
        <Problem text={refusal ? refusalText(refusal, ctx) : unreachable}>
          {pickAnother ? (
            <PickAnother sel={sel} hallKey={hallKey} className={BTN_PRIMARY} />
          ) : (
            <a href={view.cardUrl} className={BTN_PRIMARY}>
              {payByCard(slot.cardTotalCents)}
            </a>
          )}
          {buyUrl && refusal && BUY_FIXES.has(refusal.reason) && (
            <Link href={buyUrl} className={BTN_SECONDARY}>
              {buySportPack(slot.sport, hallKey)}
            </Link>
          )}
        </Problem>
      </div>
    </>
  );
}
