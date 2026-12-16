import type { MouseEvent } from "react";
import { EPTCL_FEE_DOLLARS, EPTCL_SHORT, EPTCL_ZELLE, payNote } from "@/lib/eptcl";

/* The two ways to pay the league's 2027 entry fee, side by side (Aniket, 2026-12-09: "have a
   link to pay via stripe, for zelle, show the zelle QR code"). Used twice: the page's
   "Pay the entry fee" section (through PayWithTeam, which asks for the team name first —
   "add a mandatory field for team name"), and the panel the form shows after a sign-up.
   Either way the card link carries the team in "What it's for", and the memo line names it.

   CARD → the club's pay page with card chosen, which goes on to Stripe Checkout; the
   payment is recorded there against Exton. ZELLE → Exton Sports Center's own Zelle QR
   (lib/eptcl.ts EPTCL_ZELLE, the same one the pay page shows). A Zelle payment is matched by
   its memo, so the memo line is the one instruction that matters. It asks for the same text
   the card payment carries, "EPL 2027 · <team>" (payNote; "EPTCL 2027 · <team>" until
   2026-12-15), so both read alike when they arrive (Aniket, 9 Dec: "when the $800 comes, do make a note of the team and that the
   payment is for EPTCL").

   No state of its own: PayWithTeam passes onCardClick (and cardBlocked) to stop the card
   link until a team name is in. */

export default function PayOptions({
  cardUrl,
  team,
  stacked,
  cardBlocked,
  onCardClick,
}: {
  cardUrl: string;
  team?: string;
  stacked?: boolean;
  cardBlocked?: boolean;
  onCardClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const fee = `$${EPTCL_FEE_DOLLARS}`;
  return (
    <div className={`grid gap-4 ${stacked ? "" : "sm:grid-cols-2"}`}>
      <div className="border border-[var(--color-line-2)] bg-[var(--color-void)] p-5 flex flex-col">
        <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Pay by card</p>
        <p className="text-white/75 text-[0.95rem] leading-relaxed mt-2">
          Secure checkout by Stripe. Card, Apple Pay or Google Pay.
        </p>
        <a
          href={cardUrl}
          target={cardBlocked ? undefined : "_blank"}
          rel="noreferrer"
          onClick={onCardClick}
          aria-describedby={cardBlocked ? "pay-card-hint" : undefined}
          className="mt-auto pt-4 inline-block self-start"
        >
          {/* Dimmed, but NOT aria-disabled: a screen reader would then call it unavailable
              and never say why. Pressing it explains and moves to the team field. */}
          <span className={`inline-block bg-[var(--color-ember)] text-black text-mono text-[0.78rem] transition-colors px-6 py-3.5 ${cardBlocked ? "opacity-50" : "hover:bg-[var(--color-ember-hi)]"}`}>
            Pay {fee} by card
          </span>
        </a>
        {cardBlocked && (
          <p id="pay-card-hint" className="text-white/60 text-[0.82rem] mt-2">Enter your team name above first.</p>
        )}
      </div>

      <div className="border border-[var(--color-line-2)] bg-[var(--color-void)] p-5 flex gap-4 items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={EPTCL_ZELLE.qrSvg}
          width={112}
          height={112}
          alt={`Zelle QR code: pay ${EPTCL_ZELLE.name}`}
          className="bg-white p-1 shrink-0"
        />
        {/* min-w-0 + break-words: the memo carries a team name of up to 60 characters, and the
            column beside the QR is ~115 px on a phone; it must wrap, never push the card out
            (pre-merge review, 9 Dec). */}
        <div className="min-w-0 break-words">
          <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Pay by Zelle</p>
          <p className="text-white/75 text-[0.95rem] leading-relaxed mt-2">
            Scan in your banking app to pay <b className="text-white">{EPTCL_ZELLE.name}</b> ({fee}). In the memo, put{" "}
            {team ? (
              <b className="text-white">{payNote(team)}</b>
            ) : (
              <>
                <b className="text-white whitespace-nowrap">{EPTCL_SHORT}</b> and your <b className="text-white">team name</b>
              </>
            )}
            .
          </p>
          <p className="text-white/50 text-[0.82rem] mt-2">
            No camera? In Zelle, search for <span className="text-white/80 whitespace-nowrap">{EPTCL_ZELLE.tag}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
