import spin from "./OrangishPill.module.css";
import { LOGO_DOTS, LOGO_DOTS_PATH, LOGO_HEIGHT, LOGO_INK_PATH, LOGO_WIDTH } from "./orangish-logo-paths";

/* The Orangish credit — one piece for every Exton surface: the wall screens and the website.
   ─────────────────────────────────────────────────────────────────────────────────────────
   2026-10-15, Aniket asked for a small orangish.io credit on every Exton surface; it was a pill
   ("orang" in orange, "ish.io" in white or black) until December.

   2026-12-21, THE NEW LOGO EVERYWHERE (Aniket: "Change the orangish logo on the TVs at Exton",
   "See orangish website and pick from there", then "Yes, the website too"): the booking-slot O
   and "orangish.io", drawn exactly as orangish.io draws it — boxes and letters in one ink (white
   on a dark ground, black on a light one), the dots always peach. No pill. Shapes:
   orangish-logo-paths.ts, copied from orangish-io.

   The WALL SCREENS (`tv`) are always a dark ground and never follow a theme — the same rule as
   board.css, comingsoon.module.css and ReceptionBoard: a literal white, so a visitor's
   preference can never wash out a television. Not a link, because nobody can tap a television.
   It turns about its horizontal axis (2026-10-20, OrangishPill.module.css).

   The WEBSITE follows the visitor's theme through --logo-ink in globals.css (:root white, for
   the dark values as every token there; :root[data-theme="light"] black). It is a link to
   orangish.io, in the same tab, and it stays still: it sits in a footer people read, not on a
   wall people glance at.

   Sized in em of whatever small text it sits in, about the old pill's height (its 1.05em text
   plus padding), so each call site keeps setting the size it already had. The width follows. */

const LOGO_EM = 1.45;

function Logo({ ink }: { ink: string }) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      role="img"
      aria-label="orangish.io"
      style={{ display: "block", height: `${LOGO_EM}em`, width: "auto" }}
    >
      <path fill={ink} d={LOGO_INK_PATH} />
      <path fill={LOGO_DOTS} d={LOGO_DOTS_PATH} />
    </svg>
  );
}

export default function OrangishPill({ tv = false }: { tv?: boolean }) {
  if (tv) {
    return (
      <span className={spin.stage}>
        <span className={spin.spin} style={{ display: "inline-block", verticalAlign: "middle" }}>
          <Logo ink="#FAFAFA" />
        </span>
      </span>
    );
  }
  return (
    <a href="https://orangish.io" style={{ display: "inline-block", verticalAlign: "middle", lineHeight: 0 }}>
      <Logo ink="var(--logo-ink)" />
    </a>
  );
}
