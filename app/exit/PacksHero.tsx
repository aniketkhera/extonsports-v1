"use client";

import { makeTicker, useTick } from "../components/ticker";
import { couponAt, giftLineAt, GIFT_LINE } from "./packs-offers";
import s from "./exit.module.css";
import k from "./packs.module.css";

/* Court packs, the vestibule's only panel (2026-11-03).
   ──────────────────────────────────────────────────────────────────────────
   2026-12-09: SQUASH ADDED. Squash packs went on sale that day at badminton's prices
   (Aniket: "same prices are for the badminton packs"; orangish-app #790 — court_pack_offers
   read live: squash 5 $200 / 10 $350, 60 and 120 days), and he asked for this wall too:
   "update the vestibule TV screen too - I think we have packs there listed". Three cards
   now, Badminton | Squash | Cricket, as on the reprinted poster; each row stacks its
   price under the hours (packs.module.css) to fit a third of the panel. The "no squash"
   wording rule below is history.

   Aniket: "we have that vestibule tv - have this 5/10 pack - remove others (like that
   Phoenix throwball and CCCA notice). show me a mockup first". So promos.ts gives the
   vestibule this panel alone.

   THE WORDS ARE THE PRINTED POSTER'S (orangish-app-wt-exton guides/court-packs-flyer,
   2026-10-26), which he approved after calling the detailed draft "too busy": the four
   prices as court-hours and lane-hours, "peak hours at the off-peak price, or less",
   each size with its own days "from your first game", and a code to the details at
   extonsports.com/packs. Its wording rules hold here too, and for the same reasons:
   no squash (it has no pack), no "unlimited / any time / 24-7", no "refundable", no
   "share / transfer", and court-hours rather than credits, because a credit is one
   court or lane for one hour, not one person.

   THE PRICES ARE court_pack_offers' rows at Exton, read live 2026-11-03 (badminton 5
   $200 / 10 $350, cricket 5 $275 / 10 $500, 60 and 120 days). The database sells; this
   wall only repeats it. Change a price there and change this the same day — a wall that
   quotes the wrong price is worse than none.

   THE COUPONS AND THE GIFT LINE are packs-offers.ts's dated list (2026-12-17; read the why
   there): HOLIDAY5 from Fri 18 Dec through Sun 3 Jan, NEWYEAR5 from Mon 4 Jan through
   Thu 14 Jan, one at a time, and "Gift a pack: extonsports.com/court-packs" for as long as
   the gift option is on sale (18 Dec through Sun 10 Jan). The look is the one Aniket passed for
   DIWALI2026 (5% off, valid_until 2026-11-09 05:00 UTC, "that's awesome.. push it to
   vestibule"): not a footnote, but a gold chip beside NEW and a band of its own under the
   prices, in gold (the boards' SESSION_GOLD), never the peach of the prices. The gift line
   is a tag in the head, right of the title, in the same gold: the cards' row has no height
   to give to a third line in the foot (the code card is as tall as the row). All of them
   join and leave on the SCREEN's clock, like promos.ts's dated panels: a set stays up for
   days between reloads, and an offer that has ended must not still be on the wall the next
   morning. The ticker's server snapshot is 0, so the first render has none of them and
   nothing mismatches.

   THE CODE opens https://www.extonsports.com/packs, the poster's address (a 307 to
   /court-packs, checked live 2026-11-03), with no ?code=: the codes come and go, and
   the QR is for good. public/vestibule/packs-qr.svg is GENERATED from that URL (python
   segno, version 3, error level M, 4-module quiet zone, dark #0B1623 on white): change
   the URL, regenerate it, and decode it off a screenshot before shipping.

   No heartbeat (the page that renders this sends that). Only transform and opacity
   move: the copy rises in, the code's ring pings (exit.module.css). */

const PACKS_URL = "https://www.extonsports.com/packs";

const couponTicker = makeTicker(60_000);

const SPORTS: Array<{ name: string; unit: string; rows: Array<{ qty: number; price: number }> }> = [
  { name: "Badminton", unit: "court-hours", rows: [{ qty: 5, price: 200 }, { qty: 10, price: 350 }] },
  { name: "Squash", unit: "court-hours", rows: [{ qty: 5, price: 200 }, { qty: 10, price: 350 }] },
  { name: "Cricket", unit: "lane-hours", rows: [{ qty: 5, price: 275 }, { qty: 10, price: 500 }] },
];

/* Each line's entrance, in seconds after load and again every 40 s (exit.module.css .rise). */
const at = (seconds: number) => ({ animationDelay: `${seconds}s` });

export default function PacksHero({ className }: { className?: string }) {
  const now = useTick(couponTicker);
  const coupon = couponAt(now);
  const giftUp = giftLineAt(now);
  const url = PACKS_URL.replace(/^https?:\/\/(www\.)?/, "");

  return (
    <section className={[k.hero, className].filter(Boolean).join(" ")} aria-label="Court packs">
      <div className={k.head}>
        <span className={k.chips}>
          <span className={`${k.chip} ${s.rise}`} style={at(0.1)}>New</span>
          {coupon && (
            <span className={`${k.chip} ${k.chipGold}`}>
              {coupon.chip} · {coupon.percentOff}% off
            </span>
          )}
        </span>
        {giftUp && (
          <p className={k.gift}>
            <span className={k.giftLead}>Gift a pack</span>
            <span className={k.giftUrl}>
              {GIFT_LINE.words.split("/")[0]}/<span>{GIFT_LINE.words.split("/")[1]}</span>
            </span>
          </p>
        )}
        <h2 className={`${k.title} ${s.rise}`} style={at(0.2)}>
          Court <span className={k.accent}>packs.</span>
        </h2>
        <p className={`${k.pitch} ${s.rise}`} style={at(0.45)}>
          Prepaid court time — <b>peak hours at the off-peak price, or less.</b>
        </p>
      </div>

      <div className={k.cards}>
        {SPORTS.map((sp, i) => (
          <div key={sp.name} className={`${k.card} ${s.rise}`} style={at(0.7 + i * 0.15)}>
            <div className={k.sport}>{sp.name}</div>
            {sp.rows.map((r) => (
              <div key={r.qty} className={k.row}>
                <span className={k.qty}>
                  <b>{r.qty}</b>
                  <i>{sp.unit}</i>
                </span>
                <span className={k.price}>
                  <small>$</small>
                  {r.price}
                </span>
              </div>
            ))}
          </div>
        ))}

        <div className={k.cta}>
          {/* The code and its label are ONE link, as on the other panels: the page is
              public, and nobody can scan a code on their own phone's screen. */}
          <a className={`${s.buy} ${s.riseOnce}`} href={PACKS_URL} aria-label="Buy a court pack at Exton Sports">
            <span className={`${s.scan} ${k.scan}`}>SCAN TO BUY</span>
            <span className={`${s.card} ${k.qrCard}`}>
              <span className={s.ring} aria-hidden />
              {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG; next/image adds nothing here */}
              <img className={s.code} src="/vestibule/packs-qr.svg" alt={`QR code: ${url}`} />
            </span>
          </a>
          <a className={k.url} href={PACKS_URL}>
            {url.split("/")[0]}/<span>{url.split("/")[1]}</span>
          </a>
        </div>
      </div>

      <div className={k.foot}>
        <p className={`${k.rule} ${s.rise}`} style={at(1.1)}>
          5-pack <b>60 days</b>
          <span className={k.dot}>·</span>
          10-pack <b>120 days</b> — <em>from your first game</em>
        </p>
        {coupon && (
          <p className={k.coupon}>
            <span className={k.couponLead}>{coupon.lead}</span>
            <span>
              Use code <span className={k.code}>{coupon.code}</span> for <b>{coupon.percentOff}% off</b> any pack online,
              until {coupon.untilWords}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
