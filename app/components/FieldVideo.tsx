"use client";

import { useEffect, useRef, useState } from "react";
import { FIELD_VIDEO, FIELD_VIDEO_LABEL, FIELD_VIDEO_STILL } from "@/lib/field-video";

/* The open field video's player, 2026-12-19 (lib/field-video.ts): on its own page and in the EPL
   page's venue section. Never autoplays; preload="none" because the still is its own file, so the
   13.8 MB file costs a visitor nothing until they press play.

   The cover is shown clean, with one play button, and the browser's controls come with the first
   play: a phone's controls cover the bottom 45% of a picture this small, which is where the cover's
   words are (Aniket picked the frame with them). The button sits below the middle, on open turf,
   clear of the stumps and the words. Until the page's script runs, or without it, the
   browser's controls are there as usual, so the video can always be played. */
export default function FieldVideo({ className = "", still = FIELD_VIDEO_STILL }: { className?: string; still?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [cover, setCover] = useState(false);
  // Only if nobody has pressed play before the script arrived.
  useEffect(() => { if (video.current?.paused && video.current.currentTime === 0) setCover(true); }, []);

  function play() {
    const v = video.current;
    setCover(false);
    if (!v) return;
    v.focus({ preventScroll: true });
    // Refused (a strict browser): the controls are showing now, so the visitor can start it there.
    v.play().catch(() => {});
  }

  return (
    <div className={`relative border border-[var(--color-line-2)] bg-black ${className}`}>
      <video
        ref={video}
        controls={!cover}
        playsInline
        preload="none"
        poster={still}
        width={1920}
        height={1080}
        aria-label={FIELD_VIDEO_LABEL}
        onPlay={() => setCover(false)}
        className="block w-full h-auto"
      >
        <source src={FIELD_VIDEO.href} type="video/mp4" />
      </video>
      {cover && (
        <button
          type="button"
          onClick={play}
          aria-label="Play the open field video, 40 seconds, with sound"
          className="group absolute inset-0 w-full h-full cursor-pointer"
        >
          <span
            aria-hidden
            className="absolute left-1/2 top-[66%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
            style={{ width: "clamp(60px, 9vw, 92px)", height: "clamp(60px, 9vw, 92px)", background: "var(--color-ember)", boxShadow: "0 6px 28px rgba(0,0,0,0.55)" }}
          >
            <svg viewBox="0 0 24 24" width="46%" height="46%" style={{ marginLeft: "6%" }}>
              <path d="M6 4l14 8-14 8z" fill="#0b111b" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
