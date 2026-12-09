import { EPTCL_FEE_DOLLARS, EPTCL_ZELLE } from "@/lib/eptcl";

/* The two ways to pay the EPTCL 2027 entry fee, side by side (Aniket, 2026-12-09: "have a
   link to pay via stripe, for zelle, show the zelle QR code"). Used twice: the page's
   "Pay the entry fee" section, and the panel the form shows after a sign-up — where the
   card link carries the team and contact, and the memo line names the team.

   CARD → the club's pay page with card chosen, which goes on to Stripe Checkout; the
   payment is recorded there against Exton. ZELLE → Exton Sports Center's own Zelle QR
   (lib/eptcl.ts EPTCL_ZELLE, the same one the pay page shows). A Zelle payment is matched by
   its memo, so the memo line is the one instruction that matters.

   No state and no hooks, so it renders on the server for the page and inside the client
   form alike. */

export default function PayOptions({ cardUrl, team, stacked }: { cardUrl: string; team?: string; stacked?: boolean }) {
  const fee = `$${EPTCL_FEE_DOLLARS}`;
  return (
    <div className={`grid gap-4 ${stacked ? "" : "sm:grid-cols-2"}`}>
      <div className="border border-[var(--color-line-2)] bg-[var(--color-void)] p-5 flex flex-col">
        <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Pay by card</p>
        <p className="text-white/75 text-[0.95rem] leading-relaxed mt-2">
          Secure checkout by Stripe. Card, Apple Pay or Google Pay, with no fee.
          {!team && <> Add your <b className="text-white">team name</b> where it asks what the payment is for.</>}
        </p>
        <a
          href={cardUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-auto pt-4 inline-block self-start"
        >
          <span className="inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.78rem] transition-colors px-6 py-3.5">
            Pay {fee} by card
          </span>
        </a>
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
        <div>
          <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Pay by Zelle</p>
          <p className="text-white/75 text-[0.95rem] leading-relaxed mt-2">
            Scan in your banking app to pay <b className="text-white">{EPTCL_ZELLE.name}</b> ({fee}). Put{" "}
            {team ? <b className="text-white">{team}</b> : <>your <b className="text-white">team name</b></>} in the memo.
          </p>
          <p className="text-white/50 text-[0.82rem] mt-2">
            No camera? In Zelle, search for <span className="text-white/80 whitespace-nowrap">{EPTCL_ZELLE.tag}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
