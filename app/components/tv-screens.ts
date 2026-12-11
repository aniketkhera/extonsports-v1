import type { Metadata, Viewport } from "next";

/* THE CLUB'S TELEVISIONS — one entry per physical set (2026-10-20).
   ──────────────────────────────────────────────────────────────────────────
   Aniket, 2026-10-20: "let's make this for each tv like we did for reception -
   www.extonsports.com/outside, extonsports.com/vestibule (I have two more TVs yet
   to be installed, will get to those too later)".

   Until then a TV's address said what it SHOWED, not which TV it was. The reception
   and vestibule sets both loaded /reception, each with its own key, and the old
   outside set was pointed at /exit the day it became the Starter Pack screen. So
   changing what a TV showed meant editing tvs.json on the N95, a root-owned file
   that holds pairing tokens and board keys, and a promo's URL had become a TV's
   identity.

   Now every TV has ONE address of its own, named after tv-keeper's name for it,
   and what it shows is decided HERE:
     reception  → extonsports.com/reception
     vestibule  → extonsports.com/vestibule
     outside    → extonsports.com/outside
   tv-keeper points each set at its own address once. After that, changing what a
   TV shows is its `shows:` line below plus a deploy. Every screen reloads itself
   when a deploy lands (useReloadOnDeploy), so nobody touches the box.

   ⛔ NAMES ARE NOT DECIDED HERE, AND NOT BY THE ROUTE. Whether the court board
   names bookers is decided server-side per screen KEY (board_screens.names_visible
   on the platform). Since 2026-10-25 no TV key names anyone — reception's did until
   Aniket turned it off, because players can read that TV from the courts — and
   no key at all gets the public view. Naming goes with the KEY, not the page: a
   key with names on would name people on any of these routes, and /reception
   opened with no key never does. The key
   travels in the URL fragment (#k=). Browsers keep a fragment across the apex →
   www 308 and never send it to a server.

   ── ADDING THE NEXT TV ──────────────────────────────────────────────────────
   In this repo:
   1. An entry in TV_SCREENS: `id` is the name it is paired under in tv-keeper
      (lower case, one word), `route` is "/" + id, and `shows` is what it shows.
   2. A route folder, app/<id>/page.tsx: copy app/vestibule/page.tsx and change the
      id in its three places. Use a real folder, not a catch-all at the root, so a
      mistyped address is a 404 instead of a blank screen, and no TV name can ever
      shadow one of the site's own pages. npm test fails until the folder exists.
   3. The id in the first test of tv-screens.test.mjs. That test names the sets on
      the wall on purpose, so npm test fails until the new one is added.
   4. SiteChrome needs nothing: SCREEN_PATHS below is built from this list, so the
      new route never shows the WhatsApp bubble, analytics or the visit beacon.
      (/reception had all three in its first week, because it was missed.)
      sitemap.ts needs nothing either. The page is noindex (tvMetadata) and stays
      out of the sitemap.
   5. Deploy, and check from the N95 that https://www.extonsports.com/<id> answers
      200. (The keeper's loop will not launch a page that does not load from there.)

   On the set, and on the N95 (tv-keeper, orangish-cameras repo):
   6. A new set has never been paired, and `point` refuses a name it has not paired
      ("No paired TV named …"), so it is PAIRED, not pointed. On the set: TV Name
      (Settings → System) = <id>, because tv-keeper finds a set by that name, and
      Auto Power Off = Off. Then:
        docker exec -it tv-keeper node index.js pair <id> https://extonsports.com/<id>
      and type the PIN the set shows. If the set cannot report what it is showing
      (the vestibule's firmware cannot), give it "trustAppReport": false: on
      tv-keeper's watchdog build that is `set <id> trustAppReport false`, on an
      older one an edit to tvs.json.
   7. A KEY ONLY IF IT NEEDS ONE: to name bookers on the court board, or, once the
      heartbeat ships, to be watched (only a keyed page beats). Without a key the
      board is the public view. If it needs one, then in this order (2026-10-20,
      after review):
      a. NAMES FIRST. A new key NAMES MEMBERS: board_screens.names_visible defaults
         to true. Any set the public can see must have names off. Mint it with
         `--no-names`, which exists only once orangish-app feat/screen-watchdog is
         merged; until then, set names_visible = false on the new board_screens row
         before the set is pointed at the key.
      b. Mint it for THIS address. Without BOARD_URL the script writes /board, and
         the set would show /board instead of /<id>. In orangish-app:
           BOARD_URL=https://extonsports.com/<id> node --env-file=.env.local
             scripts/provision-board-screen.mjs --location <uuid> --label "<id> TV"
             --out <file>
         (PowerShell: $env:BOARD_URL='https://extonsports.com/<id>' first.)
      c. Point the set from that file, so nobody types or reads the key, then
         relaunch it (tv-keeper ignores the fragment when it compares, so a set
         that only gained a key counts as "already showing its page" until the
         hourly reload):
           docker exec tv-keeper node index.js point <id> @/app/state/<id>.url
           docker exec tv-keeper node index.js reload <id>
         The file is a path INSIDE the container, mode 600, shredded afterwards.
         orangish-app docs/screen-watch.md ("Re-mint") has every step of that.
         ONLY tv-keeper's watchdog build understands "@<file>". Check first that
           docker exec tv-keeper grep -c "rawTarget.startsWith('@')" index.js
         prints more than 0. An older build reads "@<file>" as a /tv pairing code:
         it deletes the set's url and points it at app.orangish.io/tv?code=….
   8. Its heartbeat page name (2026-10-20): <id> goes in SCREEN_PAGES in
      app/components/screen-pure.ts (tsc fails in TvScreen.tsx, and npm test
      fails, until it does), AND in the platform's page list (orangish-app
      SCREEN_PAGES in lib/screen-watch.ts, and the board_screen_beats.page
      CHECK), the platform deployed BEFORE the site. Otherwise every beat from
      the new set, once keyed, is refused (400 "bad page") and it looks silent.

   ── SWAPPING A PROMO ────────────────────────────────────────────────────────
   Change that TV's `shows:` to another key of TV_CONTENT and deploy. A NEW promo
   needs three things: its component (like app/exit/ExitScreen.tsx), a key in
   TV_CONTENT, and its line in TvScreen.tsx (tsc fails until every key has one).
   A preview address of its own, like /exit for the Starter Pack, is optional and
   is not a TV.
   ⚠️ A KEYED TV must keep beating. tv-keeper's watchdog relaunches a keyed set
   that has beaten and then goes quiet ("silent"), and may then power-cycle it.
   That is why the heartbeat is rendered once in TvScreen.tsx, named by the TV,
   and not inside any content component (2026-10-20): a new promo beats under its
   TV's name with nothing added. Do not call useScreenHeartbeat in a content
   component: the page would beat twice a minute, under two names
   (screen-pure.test.mjs fails if one does). */

/** What a TV can show. TvScreen.tsx renders each key. `viewport` is the one the
 *  content's own page uses, so that a TV route's <head> matches it exactly: the
 *  court board's /reception sets none, and the Starter Pack's /exit sets the dark
 *  ground it paints. */
export const TV_CONTENT = {
  /** The court board, grouped by sport: app/reception/ReceptionBoard.tsx. */
  "court-board": { viewport: {} },
  /** The Squash Starter Pack promotion: app/exit/ExitScreen.tsx (preview at /exit). */
  "starter-pack": { viewport: { themeColor: "#0B1623", colorScheme: "dark" } },
  /** The bookings down the left, the promotions rotating on the right (2026-10-21):
   *  app/vestibule/VestibuleScreen.tsx. Made for the vestibule; no preview address of
   *  its own, because /vestibule is it. */
  "board-and-promos": { viewport: { themeColor: "#0B1623", colorScheme: "dark" } },
  /** One sport's box from the court board, full width and larger (2026-10-28):
   *  app/reception/SportBoard.tsx. For the sets beside the courts and lanes. */
  "badminton-board": { viewport: {} },
  "cricket-board": { viewport: {} },
  /** The players' message (2026-11-03): app/our-club/OurClubScreen.tsx, five headlines
   *  in turn over four fixed asks. Made for the exit door, read on the way out. No
   *  preview address: /outside is it. */
  "our-club": { viewport: { themeColor: "#0B1623", colorScheme: "dark" } },
} as const satisfies Record<string, { viewport: Viewport }>;

export type TvContent = keyof typeof TV_CONTENT;

/** A slide a TV lays over its own screen, 10 s the slide then 10 s the screen, round and
 *  round (2026-12-08, app/components/Interlude.tsx). TvScreen.tsx renders each. */
export type TvInterlude =
  /** Philadelphia Badminton's open play: app/open-play/OpenPlaySlide.tsx. */
  | "badminton-open-play"
  /** The 2027 cricket league (2026-12-09): app/eptcl/EptclSlide.tsx. */
  | "eptcl"
  /** A birthday greeting, one evening (2026-12-11): app/birthday/BirthdaySlide.tsx. It hides
   *  itself at midnight; take its line out in the follow-up. */
  | "birthday";

export type Tv = {
  /** The name the set is paired under in tv-keeper (tvs.json `name`). */
  id: string;
  /** Its address on extonsports.com, always "/" + id. */
  route: `/${string}`;
  /** The page's <title>. Nobody sees it on the wall. It names the TAB when somebody
   *  opens the address on a laptop. */
  title: string;
  /** Where it hangs, for a person reading this list. */
  location: string;
  /** The set, for reference: the 16:9 box makes the page fit any of them. */
  set: string;
  /** What it shows. Changing this line changes the TV. */
  shows: TvContent;
  /** The sports whose TIME UP rings the time-up chime on this set (2026-11-15,
   *  app/components/TimeUpChime.tsx), as the feed names them: "Badminton", "Cricket",
   *  "Squash". Absent = silent. Only a set that shows a countdown can ring (the court
   *  board or a sport board), and a sport board only for its own sport — the test in
   *  tv-screens.test.mjs holds both. Whether the set's browser lets the page play sound
   *  is a fact about the set: check it with ?chimetest=1 before adding a sport here. */
  chime?: readonly string[];
  /** The sports whose bookings are ANNOUNCED on this set (2026-11-16): "ending in 5
   *  minutes" while its extend codes show, and "your booking has ended" when nobody is
   *  next (app/board/chime-pure.ts SPOKEN ANNOUNCEMENTS). Only a sport with recorded clips
   *  (ANNOUNCE_LANES), on its own sport board — tv-screens.test.mjs holds both. */
  announce?: readonly string[];
  /** A slide that takes the screen in turns with what the set shows, 10 s each
   *  (2026-12-08, app/components/Interlude.tsx); between the screen's header and booking
   *  band, which stay up (2026-12-10, BetweenBands in ScreenChrome.tsx). Absent = none.
   *  Two slides take turns (2026-12-09): screen, first, second — 10 s each, a 30 s round
   *  (Aniket: "1, 2, 3, 1, 2, 3"). Three take turns the same way (2026-12-11, the birthday
   *  slide on the exit-door TV beside its two): screen, first, second, third, a 40 s round. */
  interlude?:
    | TvInterlude
    | readonly [TvInterlude, TvInterlude]
    | readonly [TvInterlude, TvInterlude, TvInterlude];
};

export const TV_SCREENS = [
  {
    id: "reception",
    route: "/reception",
    title: "Reception board",
    location: "Reception desk",
    set: 'VIZIO M55Q6-L4, 55"',
    shows: "court-board",
  },
  {
    id: "vestibule",
    route: "/vestibule",
    title: "Vestibule screen",
    location: "Vestibule",
    set: 'VIZIO W4K75M, 75"',
    /* Its own layout from 2026-10-21 (Aniket: "I don't want to be a replica of
       (almost) the reception screen"): the bookings on the left, the promotions on
       the right. "court-board" puts it back to reception's picture. */
    shows: "board-and-promos",
    /* 2026-12-08, Aniket: "Put it up as a rotation 10sec on the vestibule TV also". Over
       the whole screen as on the badminton and exit-door TVs (between the header and the
       band since 2026-12-10); the promotions on the right keep their own turns underneath.
       2026-12-09: the 2027 cricket league takes turns with it (Aniket, on the EPTCL slide's
       mock-ups for this TV, then "same 10 sec rotation"). */
    interlude: ["badminton-open-play", "eptcl"],
  },
  {
    /* Still named "outside" in tv-keeper. The set faced the street until
       2026-10-20, when it moved indoors to face the EXIT door. Renaming it would
       mean re-pairing it, which is not worth doing for a name. */
    id: "outside",
    route: "/outside",
    title: "Outside screen",
    location: "Exit door (keeper name 'outside')",
    set: 'VIZIO WHD32M, 32"',
    /* The players' message from 2026-11-03 (Aniket: "on the outside TV - I want a
       message", then "push it to the outside TV"), in place of the promotions.
       "starter-pack" puts the promotions back (Phoenix and CCCA, promos.ts's exit list). */
    shows: "our-club",
    /* 2026-12-08, Aniket: "put them up on the badminton and outside TVs as new slides -
       10 seconds per slide". Delete the line to take it down.
       2026-12-09, Aniket: "put that on the outside tv too as a page, sale [same] 10 sec
       rotation": the cricket league's slide takes turns with open play.
       2026-12-11, Aniket: "on the cricket tv and the outside tv at exton, put up a slide -
       'HAPPY BIRTHDAY Kevin Roser'": first in the round until midnight (it hides itself then);
       back to the two in the follow-up. */
    interlude: ["birthday", "badminton-open-play", "eptcl"],
  },
  {
    /* Added 2026-10-28 (10.1.10.15 on that day; DHCP, so not a fact). Aniket: "show
       only the badminton schedule", "for now". */
    id: "badminton",
    route: "/badminton",
    title: "Badminton screen",
    location: "Badminton courts",
    set: 'VIZIO M55Q6-L4, 55"',
    shows: "badminton-board",
    /* ON since 2026-11-16 (Aniket: "yes, do the same for badminton. similar chime. similar
       sounds/speech/narration"): the C5 E5 G5 chime and the badminton clips, played as
       <audio> (this VIZIO is silent through Web Audio — the sound check, same day). */
    chime: ["Badminton"],
    announce: ["Badminton"],
    /* 2026-12-08, as on the exit-door TV. Held off while a countdown or the extend codes
       show (SportBoard.tsx). */
    interlude: "badminton-open-play",
  },
  {
    /* Added 2026-10-28 (10.1.10.65 on that day). A Fire TV, NOT a VIZIO, so tv-keeper
       cannot pair or relaunch it. Since 2026-10-29 the N95 drives it over ADB instead,
       opening this address in Amazon Silk; SilkFullscreen.tsx hides Silk's toolbar. */
    id: "cricket",
    route: "/cricket",
    title: "Cricket screen",
    location: "Cricket lanes",
    set: 'Insignia NS-50F301NA24, 50" Fire TV (model AFTDCT31)',
    shows: "cricket-board",
    /* ON since 2026-11-16, after the on-site sound check (Aniket: "Cricket chime is fine",
       then the announcements, "jenny is good"). Silk plays once unlocked by the N95's
       full-screen key press after each load. */
    chime: ["Cricket"],
    announce: ["Cricket"],
    /* 2026-12-09, Aniket: "and put that on the cricket tv too, same 10 sec rotation". The
       league's slide alone here (no open play on the cricket TV). Held off while a countdown
       or the extend codes show (SportBoard.tsx), as on the badminton TV; during CCCA juniors
       the set is on the N95's replay screen instead (ReplayHandoff.tsx), so no slide then.
       2026-12-11: the birthday greeting first, until midnight, as on the exit-door TV. */
    interlude: ["birthday", "eptcl"],
  },
] as const satisfies readonly Tv[];

export type TvId = (typeof TV_SCREENS)[number]["id"];

/** One TV's entry exactly as written in TV_SCREENS. Its `id` is the TvId union
 *  ("reception" | "vestibule" | "outside"), not a string, so a prop typed by TvId,
 *  such as the heartbeat's page name, takes tv.id with no cast (2026-10-20). */
export type TvEntry = (typeof TV_SCREENS)[number];

export function tvScreen(id: TvId): TvEntry {
  const tv = TV_SCREENS.find((t) => t.id === id);
  if (!tv) throw new Error(`No TV ${id} in TV_SCREENS`);
  return tv;
}

/** A TV page's metadata: its title, and never indexed. A TV page is furniture, not a
 *  page, and a search result that lands a member on a screen with no navigation on
 *  it is a dead end. */
export function tvMetadata(id: TvId): Metadata {
  return { title: tvScreen(id).title, robots: { index: false, follow: false } };
}

/** A TV page's viewport: the one its content's own page uses (TV_CONTENT). A copy,
 *  so Next can never mutate the shared constant. */
export function tvViewport(id: TvId): Viewport {
  return { ...TV_CONTENT[tvScreen(id).shows].viewport };
}

/** The viewport of a piece of content, for the content's own preview page (/exit). */
export function contentViewport(content: TvContent): Viewport {
  return { ...TV_CONTENT[content].viewport };
}

/** Every path that is a SCREEN rather than a page somebody visits. SiteChrome skips
 *  the WhatsApp bubble, analytics and the visit beacon on these; see there for why.
 *  This is every TV's own route, plus the screens that are not any TV's address:
 *  /exit (the Starter Pack's preview, and the exit-door TV's URL until tv-keeper is
 *  re-pointed at /outside), and /board and /comingsoon (no TV shows them today;
 *  they are kept as pages). Built from TV_SCREENS so that a new TV cannot be
 *  missed out. */
export const SCREEN_PATHS: readonly string[] = [
  ...TV_SCREENS.map((t) => t.route),
  "/exit",
  "/board",
  "/comingsoon",
];
