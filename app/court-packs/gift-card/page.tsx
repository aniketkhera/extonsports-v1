import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { clientIpOf } from "@/lib/my-bookings/guard";
import { packGiftCard } from "@/lib/my-bookings/platform";
import { isGiftToken } from "@/lib/my-bookings/gift";
import {
  FALLBACK_PHONE, GIFT_COPY, giftCardBookWith, giftCardFor, giftCardFrom, giftCardHow, giftCardUseBy, giftCardWhat,
  packUnit,
} from "@/lib/my-bookings/copy";
import { FACILITY_ADDRESS_LINE } from "@/lib/legal";
import { qrMatrix, qrSvgPath } from "@/lib/qr";
import PhoneText from "../../my-bookings/_components/PhoneText";
import PrintButton from "./PrintButton";
import css from "./gift-card.module.css";

// www.extonsports.com/court-packs/gift-card?t=<token> — a gift pack's printable card,
// 2026-12-17. Aniket, 17 Dec 2026: "design a gift pack for people who want to gift a 5 or 10
// pack" → "Yes, build it" (spec, Website 4; lib/my-bookings/gift.ts).
//
// WHO SEES IT: the BUYER, from "Print the gift card" on the ready page and the link in their
// gift receipt, and the RECIPIENT, from "View your gift card" in their gift email. Either may
// print it (one US Letter page, gift-card.module.css) or show it on a phone. So it shows only
// what the recipient may see:
//   • NO PRICE, anywhere — the pack is said in hours ("5 hours of badminton");
//   • NO SIGN-IN: no code, no sign-in link. "How to start" is the platform's startUrl — its
//     booking form in pack mode, or this site (gift.ts startHref; anything else, no QR) — as a QR
//     code, and in words the way to type it from extonsports.com (copy.ts giftCardHow); booking
//     there asks the recipient's own inbox for a code at the end;
//   • the recipient's address MASKED (view.ts refuses a whole one), so they know which email
//     to book with.
//   • a FIELD pack (2026-12-21; view.ts GiftCardView.hallKey, or the sport "Field") in its own
//     words: "5 hours of the whole field (all three cricket lanes)", and to start, the form's
//     “Field” choice, where each credit is the whole field for one hour.
//
// THE TOKEN is the platform's signed reference to the pack ("<pack id>.<MAC>"). Only its shape
// is checked here (anything else: "can't find that card", no call); the platform verifies the
// signature and answers 404 for anything it did not sign (platform.ts packGiftCard).
//
// PRIVATE like /my-bookings: noindex here and in robots.ts, and next.config.ts gives the path
// private, no-store, no-referrer — the token in ?t= must not leave in a Referer when the QR's
// or the footer's link is followed — and SiteChrome lists it in PRIVATE_PATHS, so neither
// Vercel Analytics nor the visit beacon records the URL. Force-dynamic: every answer is one
// card's.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Gift card · Exton Sports Center" },
  robots: { index: false, follow: false },
};

function Page({ children }: { children: React.ReactNode }) {
  return <div className={css.page}>{children}</div>;
}

function NotFound({ text }: { text: string }) {
  return (
    <Page>
      <main className={css.notFound} role="status">
        <p className="text-cond uppercase" style={{ fontSize: "1.6rem", margin: 0 }}>
          {GIFT_COPY.cardTitle}
        </p>
        <p style={{ margin: "10px 0 0" }}>
          <PhoneText text={text} phone={FALLBACK_PHONE} />
        </p>
        <p style={{ margin: "14px 0 0" }}>
          <Link href="/">extonsports.com</Link>
        </p>
      </main>
    </Page>
  );
}

export default async function GiftCardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const t = (await searchParams).t;
  if (!isGiftToken(t)) return <NotFound text={GIFT_COPY.cardNotFound(FALLBACK_PHONE)} />;

  const r = await packGiftCard(t, clientIpOf(await headers()));
  if (r.kind === "not_found") return <NotFound text={GIFT_COPY.cardNotFound(FALLBACK_PHONE)} />;
  if (r.kind !== "ok") return <NotFound text={GIFT_COPY.cardUnavailable(FALLBACK_PHONE)} />;
  const c = r.view;

  const qr = c.startUrl ? qrMatrix(c.startUrl) : null;
  const quiet = 2;
  const useBy = giftCardUseBy(c.useBy, c.windowDays);

  return (
    <Page>
      <div className={css.toolbar}>
        <PrintButton label={GIFT_COPY.printButton} className={`${css.printButton} text-mono`} />
        <p className={css.toolbarNote}>{GIFT_COPY.printHelp}</p>
      </div>

      <main className={css.card}>
        <div className={css.head}>
          <Image src="/favicon.png" alt="Exton Sports Center" width={1254} height={1254} sizes="106px" className={css.logo} loading="eager" />
          <div>
            <p className={`${css.eyebrow} text-mono`}>{GIFT_COPY.cardTitle}</p>
            <p className={`${css.club} text-cond uppercase`}>{c.clubName}</p>
          </div>
        </div>

        <h1 className={`${css.title} text-cond`}>{giftCardFor(c.recipientName)}</h1>
        <p className={css.what}>{giftCardWhat(c.credits, c.sport, c.clubName, c.hallKey)}</p>
        <p className={css.from}>{giftCardFrom(c.fromName)}</p>
        {c.message && <p className={css.message}>{c.message}</p>}

        <section className={css.start} aria-label="How to start">
          {qr && (
            <svg
              className={css.qr}
              viewBox={`0 0 ${qr.size + quiet * 2} ${qr.size + quiet * 2}`}
              shapeRendering="crispEdges"
              role="img"
              aria-label="QR code: start booking with this pack"
            >
              <rect width="100%" height="100%" fill="#ffffff" />
              <path d={qrSvgPath(qr, quiet)} fill="#0a1019" />
            </svg>
          )}
          <div className={css.startText}>
            {c.startUrl && <p className={css.how}>{giftCardHow(c.startUrl)}</p>}
            <p className={css.small}>{giftCardBookWith(c.recipientEmailMasked, packUnit(c))}</p>
            {useBy && <p className={css.small}>{useBy}</p>}
          </div>
        </section>

        <footer className={css.foot}>
          <span>{FACILITY_ADDRESS_LINE}</span>
          <span>extonsports.com</span>
        </footer>
      </main>
    </Page>
  );
}
