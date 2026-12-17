import type { Metadata } from "next";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import EptclBand, { eptclBandShowing } from "./components/EptclBand";
import HolidayGiftNotice from "./components/HolidayGiftNotice";
import { holidayGiftNoticeShowing } from "@/lib/holiday-promo";
import CtaBanner from "./components/CtaBanner";
import TrustStrip from "./components/TrustStrip";
import Sports from "./components/Sports";
import About from "./components/About";
import Footer from "./components/Footer";

export const metadata: Metadata = {
  title: {
    absolute:
      "Exton Sports Center — pay-to-play multi-sport club · open 24/7",
  },
  description:
    "Cricket, squash, badminton, throwball and indoor turf — under one roof in Exton, PA, and the whole cricket hall as a field. Book a court by the hour, no membership required. Open 24/7. Coaching delivered through Orangish.",
  alternates: { canonical: "/" },
};

/* Rebuilt at most hourly (review, 2026-10-14). The page is prerendered, and two
   things on it are chosen by today's club-local date — the PBA timetable
   (lib/pba-schedule.ts, which changes on 2 and 30 November) and rosterIntro on the
   academies row. Without this the HTML only moved on to a new date's copy when the
   site was next deployed, and crawlers and first paint showed the old one. */
export const revalidate = 3600

export default function Home() {
  // The 2027 cricket league's band, while registration is open (EptclBand.tsx). Since 2026-12-11 it is
  // pinned to the foot of the screen at every width, where the mailing-list bar used to be,
  // and .eptcl-band-room pads the page's foot by exactly its height (globals.css), so the
  // footer ends above it; below md it also gives the footer room at its foot for the booking
  // bubble parked above the band. No band, no class, no padding: nothing is left reserved,
  // except that below md the footer always keeps room for the bubble (.home-root).
  const band = eptclBandShowing();
  // The holiday gift notice, 18 Dec – 10 Jan (lib/holiday-promo.ts): a strip under the nav, which
  // takes the nav's clearance, so the hero drops its own while it shows. The league's band at the
  // foot of the screen is untouched.
  const holiday = holidayGiftNoticeShowing();
  return (
    <div className={band ? "relative home-root eptcl-band-room" : "relative home-root"}>
      <Nav />
      {holiday && <HolidayGiftNotice />}
      <main>
        <Hero clearNav={!holiday} />
        <TrustStrip />
        <Sports />
        <About />
        {/* The mailing-list sign-up (id="waitlist"): an ordinary section since 2026-12-11,
            the last one before the footer. Until then it was a bar fixed to the foot of the
            screen, rendered outside <main>; CtaBanner.tsx has the history. */}
        <CtaBanner />
      </main>
      <Footer />
      {/* The band is position:fixed (globals.css, .eptcl-band-dock), so where it sits in the
          markup changes nothing on screen; it comes LAST so that a keyboard or a screen reader
          meets the page's own content and footer first and the announcement after them. Its
          own <aside> (EptclBandDock) keeps it in a landmark outside <main>. */}
      {band && <EptclBand />}
    </div>
  );
}
