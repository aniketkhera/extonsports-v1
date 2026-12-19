/* The cricket ball machine's how-to, 2026-12-18: one place for its address, its files and its
   words, shared by the page (app/ball-machine/page.tsx), the sitemap and the test
   (lib/ball-machine.test.mjs).

   The facts are the ones in Sachin's how-to video of the club's machine, and they match the
   cartoon video and the two-page PDF made from it (sources in
   ~/exton-sports-marketing/ball-machine-guide-2026-12/ on orangish-home): a two-wheel bowling
   machine, a speed dial per wheel (0 to 9; 9 and 9 is about 95 mph), black star knobs that lock
   the aim, a feeder for up to 12 balls that bowls about one every 20 seconds. Tennis or leather balls
   (Aniket, 2026-12-18: "the ball machine can be used for leather ball too"; until then every text
   said tennis only); the pads-and-gloves line goes with it.

   BALL_MACHINE_PATH is the address orangish-app links to from Exton's booking page and booking
   emails (features.ball_machine_video_url, orangish-app docs/ball-machine.md). Moving the page
   breaks those links: redirect the old address in next.config.ts if it ever moves. A new video
   or guide keeps the file name (public/ files are served must-revalidate, so nobody is left on
   the old one); the byte counts below are checked against the files by the test. */

export const BALL_MACHINE_PATH = "/ball-machine";

/** Dollars an hour, cricket and squash alike (Aniket, 2026-12-19: "Rate, same 20 per hour, for both
 *  sports"). Shown on the home page's rates only; what a guest pays is the platform's own price. */
export const BALL_MACHINE_RATE = 20;
/** The cricket machine is out for repair (it smoked on 2026-12-19; Aniket: "switch it off until it's
 *  repaired"). While true the home page offers no cricket machine. Set false when it is back, together
 *  with orangish-app's features.ball_machine, which is what stops it being booked. */
export const CRICKET_MACHINE_OUT = true;
/** The rate-card rows (lib/rates.ts `sport`) that carry the "Ball machine" line. */
export const BALL_MACHINE_SPORTS: readonly string[] = CRICKET_MACHINE_OUT ? ["Squash"] : ["Cricket", "Squash"];

export const BALL_MACHINE_VIDEO = { href: "/ball-machine/how-to.mp4", bytes: 4_585_398 } as const;
export const BALL_MACHINE_GUIDE = { href: "/ball-machine/guide.pdf", bytes: 1_386_425 } as const;
export const BALL_MACHINE_POSTER = "/ball-machine/how-to-poster.jpg";

export const BALL_MACHINE_STEPS: readonly { title: string; points: readonly string[] }[] = [
  {
    title: "Aim it",
    points: [
      "Loosen the black knobs.",
      "Point the machine at the stumps.",
      "Tilt it up or down for the length you want.",
      "Tighten the knobs.",
    ],
  },
  {
    title: "Set the speed",
    points: [
      "Both dials on the same number: a straight ball.",
      "Start low and build up.",
      "9 and 9 is about 95 mph.",
    ],
  },
  {
    title: "Swing and spin",
    points: [
      "Set the two dials to different numbers.",
      "The ball swings in or out, or spins.",
      "Small differences first; swap the numbers to swing it the other way.",
    ],
  },
  {
    title: "Load the feeder",
    points: ["Put up to 12 balls, tennis or leather, in the chute.", "Do it with the machine switched off."],
  },
  {
    title: "Switch on, then feed",
    points: [
      "Switch the machine on and let the wheels get up to speed.",
      "Press the feeder button.",
      "It bowls about one ball every 20 seconds.",
    ],
  },
];

export const BALL_MACHINE_SAFETY: readonly string[] = [
  "Wear a helmet. Leather balls: pads and gloves too.",
  "Never stand or walk in front of the machine while it is on.",
  "Switch it off before you adjust it or refill the feeder.",
  "Done? Switch it off and wheel it to the side of the lane.",
];

export function fileSize(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`;
}
