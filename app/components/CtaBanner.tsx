"use client";

import { useEffect, useRef, useState } from "react";

/* The home page's mailing-list sign-up, "Join our Mailing List", id="waitlist".

   AN ORDINARY SECTION SINCE 2026-12-11 (Aniket: "unpin the bottom band with "Join our
   mailing list". Move that to an approprioate section on the main page."). Until then it
   was a bar fixed to the foot of every home-page screen (z-40), whose heading folded away
   on phones while scrolling up; the league's band (EptclBand.tsx) took that place. Now it is the
   last section of <main> (app/page.tsx), after About and right above the footer, where a
   reader who has reached the end of the page looks for a sign-up. Nothing in it is fixed,
   sticky or scroll-driven any more, so the scroll-direction hook and the collapsing copy
   went with the bar.

   Unchanged: the ember ground (the site's sign-up colour), the words ("Join our Mailing
   List", the two placeholders, "Notify Me", the success and error lines), id="waitlist"
   (the target of every #waitlist link, e.g. lib/booking.ts bookingTarget), and the request:
   POST /api/waitlist with name, email, and the referrer and utm_* read at submit time.

   Layout: the sections' own column (About, Sports: 1280px wide, px-4 / sm:px-6 / md:px-12).
   From lg (1024px) the heading sits left and the form right. Below lg they stack: the
   heading above a full-width row of name, email and button from sm, and below sm each input
   and the button on a full-width row of their own, so on a phone both fields are always
   visible. Side by side started at md at first; between 768 and about 880px (an iPad held
   upright) that squeezed the inputs to a third of the row and cut their placeholders and
   typed addresses short ("Email — be first", review 11 Dec), so it waits for lg.

   New with the move: real labels on the two inputs (visually hidden; a placeholder is not a
   label), autocomplete hints, 16px input text (iOS Safari zooms the page into any smaller
   field on focus), a 48px button to match the fields, the outcome announced to screen
   readers (the success line goes into a role="status" region that is always in the page, as
   a live region added together with its text is often not read out, and takes the focus
   the vanished button had), and scroll-mt-16, so a #waitlist jump lands below the 64px fixed nav and not
   under it.

   BOTH THEMES: --color-ember is #F89B72 in each (globals.css never remaps it), and the
   section's type is black, white and the ember literal, none of which the light theme
   remaps (it remaps .text-white and .text-[var(--color-ember)], so neither is used here;
   the button's ember text is the literal #F89B72 for that reason, about 9.9:1 on black,
   where the light theme's remapped ember-ink would be 5:1). Black on ember is about 9.9:1,
   the placeholders (black at 55% on white) about 4.7:1, the error line about 6.6:1. */
export default function CtaBanner() {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const done = useRef<HTMLDivElement>(null);
  // The form, and the button that had the focus, are gone once it is sent: hand the focus to
  // the success line rather than let it drop to <body>.
  useEffect(() => {
    if (state === "ok") done.current?.focus();
  }, [state]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending");

    // Capture acquisition context at submit time
    const params = new URLSearchParams(window.location.search);
    const acquisition = {
      referrer:     document.referrer || null,
      utm_source:   params.get("utm_source"),
      utm_medium:   params.get("utm_medium"),
      utm_campaign: params.get("utm_campaign"),
    };

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), ...acquisition }),
      });
      if (!res.ok) throw new Error();
      setState("ok");
      (e.target as HTMLFormElement).reset();
    } catch {
      setState("err");
    }
  }

  const field =
    "w-full min-w-0 bg-white border-2 border-white text-black placeholder:text-black/55 px-3.5 py-3 text-[1rem] leading-tight focus:outline-none focus:border-black font-medium";

  return (
    <section
      id="waitlist"
      aria-labelledby="waitlist-heading"
      className="scroll-mt-16 bg-[var(--color-ember)] px-4 sm:px-6 md:px-12 py-10 md:py-14"
    >
      <div className="mx-auto max-w-[1280px] flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <h2
          id="waitlist-heading"
          className="text-cond text-black leading-tight shrink-0"
          style={{ fontSize: "clamp(1.7rem, 3.2vw, 2.5rem)", letterSpacing: "0.02em" }}
        >
          Join our Mailing List
        </h2>
        {/* No subline. It named a single opening date ("Badminton, Cricket & Turf opening
            October 5, 2026") and went 2026-10-02: the sports no longer shared one date, and
            this had stopped being an opening announcement. It is a mailing-list sign-up, so
            it says that and nothing it would have to keep true. */}

        <div className="w-full lg:max-w-[640px]">
          <div ref={done} role="status" tabIndex={-1} className="focus:outline-none">
            {state === "ok" && (
              <p className="text-cond text-black text-[1.15rem] font-bold">
                🎉 You&apos;re on the list — we&apos;ll be in touch!
              </p>
            )}
          </div>
          {state !== "ok" && (
            <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2 sm:items-stretch">
              <label htmlFor="waitlist-name" className="sr-only">Your name</label>
              <input
                id="waitlist-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                required
                className={`${field} sm:flex-[2]`}
              />
              <label htmlFor="waitlist-email" className="sr-only">Email</label>
              <input
                id="waitlist-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Email — be first to know"
                required
                className={`${field} sm:flex-[3]`}
              />
              <button
                type="submit"
                disabled={state === "sending"}
                className="min-h-12 bg-black hover:bg-[#1A1A1A] text-[#F89B72] text-cond text-[1rem] px-6 py-3 transition whitespace-nowrap disabled:opacity-60 tracking-wide shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                {state === "sending" ? "…" : "Notify Me"}
              </button>
            </form>
          )}

          {state === "err" && (
            <p role="alert" className="text-black/75 text-[0.85rem] mt-2">
              Something went wrong — try again.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
