import type { NextConfig } from "next";

// The headers every /my-bookings answer carries, 2026-10-20 — pages, the link route and
// its API alike. private, no-store: each answer is one guest's, several set or clear the
// device cookie, and no CDN or back-forward cache may hand one to the next person on a
// shared device. no-referrer: nothing from this path (in particular /my-bookings/link's
// token) may leave in a Referer. noindex: belt to robots.ts's braces. The route handlers
// set the first two themselves as well, so neither depends on this file alone.
const MY_BOOKINGS_HEADERS = [
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];

const nextConfig: NextConfig = {
  transpilePackages: ['mailer-admin'],

  async headers() {
    return [
      { source: '/my-bookings', headers: MY_BOOKINGS_HEADERS },
      { source: '/my-bookings/:path*', headers: MY_BOOKINGS_HEADERS },
      { source: '/api/my-bookings/:path*', headers: MY_BOOKINGS_HEADERS },
      // The court pack's checkout relay, 2026-10-21 (orangish-app docs/court-packs.md
      // §8.2): its body carries the buyer's email and its answer a Stripe Checkout URL, so
      // the same private, no-store answer. The pack's receipt page,
      // /my-bookings/pack/ready?cs=, is already under /my-bookings/:path* above.
      // /court-packs and /court-packs/terms are PUBLIC pages and are deliberately not
      // listed here. 2026-10-22: the relay moved from /api/5-pack with the rename to
      // "court packs" (Aniket), and this rule moved WITH it — left on the old path, the new
      // relay's answer would silently lose private/no-store.
      { source: '/api/court-packs/:path*', headers: MY_BOOKINGS_HEADERS },
      // A gift pack's printable card, 2026-12-17 (app/court-packs/gift-card/page.tsx): one
      // card's names and message, reached by a signed token in ?t=. The same three headers —
      // no-referrer above all, so the token never leaves in a Referer when the card's QR or
      // footer link is followed. By its own path: the rest of /court-packs stays public.
      { source: '/court-packs/gift-card', headers: MY_BOOKINGS_HEADERS },
      // /academies, 2026-11-16 (orangish-app docs/academy-page.md §4): PBA's and CCCA's
      // signed-in page — one partner's time, a sign-in token parked by /academies/link, and a
      // write that adds on-account charges. The same three headers, for the same reasons; the
      // route handlers set the first two themselves too.
      //
      // ⚠️ THE THREE PAGE PATHS BY NAME, NOT /academies/:path*. public/academies/ holds the
      // CCCA shield and crest, served at /academies/ccca-*.png to the home page, the calendar
      // and the wall TVs; a wildcard here would make those images no-store and noindex.
      { source: '/academies', headers: MY_BOOKINGS_HEADERS },
      { source: '/academies/link', headers: MY_BOOKINGS_HEADERS },
      { source: '/academies/open', headers: MY_BOOKINGS_HEADERS },
      { source: '/api/academies/:path*', headers: MY_BOOKINGS_HEADERS },
    ];
  },

  // The head-badminton-coach posting came down with the careers section, and
  // head-cricket-coach came down before it. Both were live, both were `index,
  // follow`, both carried JobPosting JSON-LD, and both were submitted in
  // sitemap.xml at priority 0.8 — so they are indexed, and they were linked
  // from outbound recruiting posts. Removing the sitemap entry stops the site
  // ADVERTISING a URL; it does not deindex it. Without this, every cached
  // search result and every inbound recruiting link lands on Next's built-in
  // 404 — no nav, no footer, no branding, no way back into the site.
  //
  // Both forms are listed because `:path*` matching the bare parent is not
  // something to rely on. `permanent: true` emits 308 rather than 301 on this
  // version of Next; Google honours it as permanent either way.
  async redirects() {
    return [
      { source: '/careers', destination: '/', permanent: true },
      { source: '/careers/:path*', destination: '/', permanent: true },

      // ── /live → / (2026-12-21) ─────────────────────────────────────────────
      // Aniket, 2026-12-21: stop livestreaming the coaching sessions ("no one watches it, and
      // it just uses up computation"). The page, its LIVE NOW badge and the wall TVs' band
      // went with the stream (orangish-cameras stream-gate removed the same day). /live was
      // on the club's walls and in emailed day links (/live/<token>), so both forms land on
      // the home page instead of a bare 404. Temporary (307) rather than 308 on purpose: a
      // browser caches a 308 for good, and the address may be wanted for something else.
      { source: '/live', destination: '/', permanent: false },
      { source: '/live/:path*', destination: '/', permanent: false },

      // ── /5-pack → /court-packs (2026-10-22) ────────────────────────────────
      // Aniket, 2026-10-22: the product is "court packs" now, in two sizes, so the buy page
      // and its terms moved (lib/booking.ts PACK_PATH, PACK_TERMS_PATH). Nothing public ever
      // linked /5-pack (PACKS_LIVE was never on, the page was noindex and out of the
      // sitemap), but the platform builds three links from ITS copy of the paths — Stripe's
      // cancel_url, the desk Checkout's consent line and the booking form's buy link — so
      // these cover the minutes the two deploys disagree, and any Checkout made before the
      // app moved. Permanent (308), as decided: the old name is not coming back. Next passes
      // the query through, so /5-pack?sport=<id> lands on /court-packs?sport=<id> with its
      // tile picked. One exact rule per page: there is nothing else under /5-pack.
      { source: '/5-pack', destination: '/court-packs', permanent: true },
      { source: '/5-pack/terms', destination: '/court-packs/terms', permanent: true },

      // ── /tcl and /eptcl → /epl (2026-12-15) ────────────────────────────────
      // The 2027 cricket league's page (lib/eptcl.ts EPTCL_PATH): /eptcl on 9 Dec, /tcl from
      // 10 Dec (Aniket: "change the url to extonsports.com/tcl"), /epl since 15 Dec (Aniket:
      // "let's change this to EPL - exton premier league"). Both old addresses are printed on
      // flyers and under their QR codes (which encode https://www.extonsports.com/eptcl and
      // .../tcl), shown in the intro video and written in emails already sent, so they must
      // keep working for good, and each goes STRAIGHT to /epl, one hop. (A browser that kept
      // the 308 of 10 to 15 Dec still goes /eptcl -> /tcl -> /epl.) TEMPORARY (307), on purpose:
      // the name changed three times in a week, and a browser that kept a 308 from /tcl to /epl
      // would loop if the page ever went back to /tcl. Make them permanent once the league has
      // started. The files below stay 308: their targets only ever move forward. Next keeps the query,
      // and a browser keeps the fragment, so /tcl#register lands on /epl#register.
      //
      // ⚠️ EXACTLY /tcl AND /eptcl, NEVER /tcl/:path* OR /eptcl/:path*. public/eptcl/ still
      // serves the crest, the QR codes, the stream picture and the Zelle QR that confirmation
      // emails already sent show; redirects run before the filesystem, so a wildcard here
      // would send every one of them to a 404 under /epl/. /tcl/ and /eptcl/ need no rule:
      // Next's own trailing-slash 308 (/tcl/ -> /tcl) runs before this list. The QRs' www
      // addresses are one hop; a typed apex address is two (apex /tcl -> apex /epl -> www),
      // like /packs. lib/epl-redirect.test.mjs walks every one of these.
      // Squash open play (2026-12-22): the page is /squashopenplay, as the flyer prints it; the
      // hyphenated spelling people may type lands there too. Exact path only.
      { source: '/squash-open-play', destination: '/squashopenplay', permanent: false },
      { source: '/tcl', destination: '/epl', permanent: false },
      { source: '/eptcl', destination: '/epl', permanent: false },
      // The files people have linked, downloaded or forwarded are in public/epl/ now, under
      // the new name, so an old link gets the current file: one exact rule each, and one per
      // folder for the draw pages and the venue photos, whose own names did not change (:file
      // is a single segment). The share picture's address is what an app re-reads for an old
      // link preview; the crest's was on the pages still open in browsers and on the TVs when
      // the new one went up.
      { source: '/tcl/flyer.pdf', destination: '/epl/flyer.pdf', permanent: true },
      { source: '/tcl/flyer.png', destination: '/epl/flyer.png', permanent: true },
      { source: '/tcl/video.mp4', destination: '/epl/video.mp4', permanent: true },
      { source: '/tcl/video-poster.jpg', destination: '/epl/video-poster.jpg', permanent: true },
      { source: '/tcl/venue/:file', destination: '/epl/venue/:file', permanent: true },
      { source: '/eptcl/draws/:file', destination: '/epl/draws/:file', permanent: true },
      { source: '/eptcl/eptcl-2027-draw.pdf', destination: '/epl/epl-2027-draw.pdf', permanent: true },
      { source: '/eptcl/eptcl-2027-draws.pdf', destination: '/epl/epl-2027-draws.pdf', permanent: true },
      { source: '/eptcl/eptcl-2027-draw.webp', destination: '/epl/epl-2027-draw.webp', permanent: true },
      { source: '/eptcl/tcl-2027-share.jpg', destination: '/epl/epl-2027-share.jpg', permanent: true },
      { source: '/eptcl/eptcl-logo.svg', destination: '/eptcl/epl-logo.svg', permanent: true },

      // ── /packs → /court-packs (2026-10-26) ─────────────────────────────────
      // The short address printed under the court-packs flyer's QR. Aniket, 2026-10-26: the
      // flyer is too busy, "make a 'marketing' one, and then the QR code takes to the details
      // on extonsports.com/packs". So the poster carries prices and a QR, and every rule lives
      // on /court-packs. permanent: false (307), as for /pay below: this address is on paper,
      // and a browser that cached a 308 could never be sent anywhere else. /packs/:path*
      // reaches the sport short links (/packs/badminton) and the terms; Next passes the query
      // through. The QR encodes www, so it is one hop. A typed apex address takes two (apex
      // /packs -> apex /court-packs -> www): the destination is relative, so matching before
      // the apex rule does not save a hop here, unlike /pay, whose destination is absolute.
      { source: '/packs', destination: '/court-packs', permanent: false },
      { source: '/packs/:path*', destination: '/court-packs/:path*', permanent: false },

      // ── /pay → the pay page in the Orangish app (2026-10-15) ───────────────
      // The address Aniket's Gmail footer prints ("Pay online: extonsports.com/pay ·
      // Zelle or card"). The page itself lives in orangish-app (/pay/exton-sports), in
      // this site's look, because money, Stripe, receipts and the record of each payment
      // stay in the one system that already handles them; this site stays a brochure.
      //
      // ABOVE the apex -> www rule on purpose: the first match wins, so both hosts go
      // straight to the app in ONE hop instead of apex -> www -> app.
      //
      // permanent: false (307), NOT 308: browsers cache a 308 indefinitely, and the club
      // front-doors plan may move the app's URL. No ?theme= is carried — the Gmail link
      // has none — so the page falls back to its own cookie, then to light, as the
      // booking page does. Not in app/sitemap.ts: it is a redirect, not a page.
      { source: '/pay', destination: 'https://app.orangish.io/pay/exton-sports', permanent: false },

      // ── /recording/<code> → the booker's session video on the app (2026-11-04) ──────────
      // The "Thanks for playing" clip email links here so the booker sees the club's address;
      // the page itself (clip, checkout, download) runs on the app. Aniket, 2026-11-04, on
      // forwarding rather than proxying: "forwarding is fine". A proxy would have to carry the
      // app's scripts, styles, clip and checkout routes as well, because they are relative.
      // A redirect keeps the query string, so ?buy= and ?court= from the email survive. Same
      // reasons as /pay above: above the apex rule for one hop, and 307, never a cached 308.
      // /recording alone is not matched. Not in app/sitemap.ts: the code is a private link.
      { source: '/recording/:code', destination: 'https://app.orangish.io/recording/exton-sports/:code', permanent: false },

      // ── /music → the hall speakers' control page (2026-10-29) ──────────────
      // Aniket, 2026-10-29: "put it up on extonsports.com/music ... keep it open, its ok for
      // now. just trying it out." The page runs on the camera box at the club (speaker-control,
      // published with Tailscale Funnel on :8443) and drives the Sonos speakers over the club
      // LAN; there is no copy of it here. It is OPEN — anyone with the address can change the
      // music — so the box rate-limits and logs every command, caps volume, and can switch all
      // control off (PUBLIC_CONTROL=false) while the page still shows what is playing.
      // A redirect, not a rewrite: the page calls its API by relative paths, which a rewrite at
      // /music would send to this site's own /api. permanent: false (307), like /pay, because
      // this is a trial and the target will move (the plan is a staff-only page in the app).
      // Above the apex rule so both hosts take one hop. Not in app/sitemap.ts.
      { source: '/music', destination: 'https://exton-sports.taildf9e01.ts.net:8443/', permanent: false },

      // ── /field → the whole-field booking page (2026-11-03) ─────────────────
      // One short address to put in an email to a baseball coach, where the real target is
      // seventy characters of query string. The Field hall is all three cricket lanes with
      // the dividers pulled back — 100 × 30 ft of turf, court_halls key 'field', $150 peak
      // / $130 off-peak, up to 20 players.
      //
      // ⚠️ THE COLON IS PERCENT-ENCODED ON PURPOSE, AND MUST STAY THAT WAY. The hall's
      // sport id is literally "hall:field" (orangish-app lib/court-hall-rules.ts,
      // HALL_ID_PREFIX), and Next parses a bare ":field" in a DESTINATION as a path
      // parameter — it is not captured by this source, so it would be substituted with
      // nothing and the booking page would open with no sport chosen at all. The Next docs
      // warn about exactly this. %3A is the same character to the page, which reads it back
      // as "hall:field" once the query is decoded; checked against the live page before
      // shipping.
      //
      // permanent: false (307), like /pay and /music: this address is going into cold email
      // and onto paper, and the club front-doors plan may move the app's URL. A browser that
      // cached a 308 could never be sent anywhere else. Above the apex rule so both hosts
      // take one hop. Not in app/sitemap.ts: it is a redirect, not a page.
      { source: '/field', destination: 'https://app.orangish.io/book-court/exton-sports?sport_id=hall%3Afield', permanent: false },

      // The POWER x SeRa workshop page is gone (2026-11-03: it ran Fri 30 Oct, and the page
      // still said sign-ups had started and carried the organiser's phone number). Its flyer
      // and QR are still out there, so the address lands on SeRa's ongoing class rather than
      // a 404. 307, like /field: a cached 308 could never be pointed anywhere else.
      { source: '/fitnessworkshop', destination: 'https://app.orangish.io/c/bollywood', permanent: false },

      // ── /waiver → the open waiver-signing page in the Orangish app (2026-11-15) ──────────
      // The waiver's "open link" (orangish-app docs/exton-waiver-draft.md, "The open link"):
      // anyone the platform does not know — a walk-in, a subscriber, a partner player's parent —
      // gives an email and a name there and is sent a signing link of their own. The admin
      // panel's front-desk QR encodes https://www.extonsports.com/waiver, the club's own
      // address, so a printed code outlives any change to the app's paths. That is the point of
      // this hop, and why it is permanent: false (307), like /pay: a browser that cached a 308
      // could never be re-pointed, and the club front-doors plan may move the app's URL. Above
      // the apex rule so both hosts take one hop.
      //
      // /waiver/ needs no rule of its own and could not have one: Next's trailing-slash 308
      // (/waiver/ -> /waiver) runs before every rule in this list, then this one answers. Exact
      // on purpose: /waiver/<anything> is not forwarded — the app's per-person links are
      // app.orangish.io/waiver/<token> and never pass through this site. Not in app/sitemap.ts,
      // the nav or the footer: it is a redirect, not a page.
      { source: '/waiver', destination: 'https://app.orangish.io/sign-waiver/exton-sports', permanent: false },

      // ── ONE CANONICAL HOST: www ────────────────────────────────────────────
      // Until 2026-09-30 the apex and www BOTH served 200 with no redirect
      // between them, while the site declared the APEX canonical (metadataBase,
      // robots host, sitemap) — so a visitor arriving on www got pages whose own
      // canonical pointed at a different hostname, and the same content lived at
      // two addresses.
      //
      // ⚠️ THE DIRECTION IS www, NOT apex, AND IT IS NOT A STYLE CHOICE. The
      // A2P 10DLC customer profile registers https://www.extonsports.com and is
      // `twilio-approved`. Editing an approved profile risks pushing it back into
      // review, which would cost far more than the code churn of moving the
      // site's canonical to match it. So the registration is fixed and the site
      // moves. The sibling squashtigers.com is already apex -> www for the same
      // reason. The A2P campaign was rejected on 2026-09-30 (errors 30908 and
      // 30882) with the split still in place; whether the split caused it is
      // unproven, but a vetter following the registered URL must not land on a
      // page that disclaims its own hostname.
      //
      // Everything the site asserts about itself moved with this in the same
      // commit: metadataBase and the OpenGraph + JSON-LD urls in app/layout.tsx,
      // and host + sitemap in app/robots.ts, and the base in app/sitemap.ts.
      // Change one without the others and the contradiction is simply relocated.
      //
      // Outbound links that still name the apex — the QR code, the reception TV
      // card, the email templates — are deliberately LEFT ALONE. They are
      // printed or already sent, they cost one 308 hop, and rewriting a QR
      // target nobody can re-print is worse than the hop.
      //
      // If this ever needs inverting, the order is: change the Twilio customer
      // profile website first, wait for it to re-approve, then move the site.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'extonsports.com' }],
        destination: 'https://www.extonsports.com/:path*',
        permanent: true,
      },
    ];
  },

  // extonsports.com/orangish (2026-11-04, Aniket: "can we put up this page on
  // extonsports.com/orangish"): the Orangish pitch for other clubs, a self-contained static
  // page in public/orangish/ with its own screenshots. A rewrite, not a redirect, so the
  // address people are sent stays /orangish. Rewrites run after the redirects above, so the
  // apex still hops to www first.
  async rewrites() {
    return [
      { source: '/orangish', destination: '/orangish/index.html' },

      // /EPL → /epl, and the other pages people type by hand (2026-12-26): in capitals they were
      // a 404. ⚠️ HERE, NEVER IN redirects(): sources match in any capitals, and redirects run
      // before the pages, so the same rule there would send /epl to itself for ever. These run
      // after the pages, so only the other spellings get this far. app/api/lowercase has the rest.
      { source: '/epl', destination: '/api/lowercase/epl' },
      { source: '/calendar', destination: '/api/lowercase/calendar' },
      { source: '/squashopenplay', destination: '/api/lowercase/squashopenplay' },
      { source: '/court-packs', destination: '/api/lowercase/court-packs' },
      { source: '/ball-machine', destination: '/api/lowercase/ball-machine' },
      { source: '/field-video', destination: '/api/lowercase/field-video' },
    ];
  },
};

export default nextConfig;
