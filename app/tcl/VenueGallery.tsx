"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, TouchEvent } from "react";
import css from "./venue.module.css";
import { VENUE_PHOTOS, gridLine } from "./venue-photos";

/* "The venue" on extonsports.com/tcl, 2026-12-11: the eight photos as a mosaic, each opening
   larger in a lightbox. The photos, their alt text and where each sits in the mosaic are
   venue-photos.ts's; the layout is venue.module.css's.

   - Each tile is a link to its large JPEG, so without JavaScript (or with a modified click:
     a new tab, a download) it simply opens the photo. With it, a plain click opens the
     lightbox instead.
   - The lightbox is the browser's own modal <dialog>: it traps focus, Esc closes it, and the
     page behind is inert. Also closed by its Close button or a click outside the photo.
     Previous / Next buttons, the left and right arrow keys and a sideways swipe move
     between photos, wrapping round. Text buttons, no arrow glyphs (Aniket, on the home
     page band and this page's own links: "dont do any arrow", "remove the arrows").
   - On close, focus goes back to the tile that opened it. The page behind cannot scroll
     while it is open (venue.module.css), and is exactly where it was afterwards.
   - The large photo is in the page only while the lightbox is open, so a visitor who never
     opens it never downloads one; once open, the photos either side are fetched ahead. */

const N = VENUE_PHOTOS.length;

const SIZES_LEAD = "(min-width: 1180px) 560px, (min-width: 768px) 50vw, 100vw";
const SIZES_TILE = "(min-width: 1180px) 280px, (min-width: 768px) 25vw, 50vw";

export default function VenueGallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const tiles = useRef<(HTMLAnchorElement | null)[]>([]);
  const opener = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const photo = VENUE_PHOTOS[index];

  const step = (by: number) => setIndex((i) => (i + by + N) % N);
  const close = () => dialog.current?.close();

  // Fetch the photos either side ahead, so Previous / Next show at once.
  useEffect(() => {
    if (!isOpen) return;
    for (const by of [1, -1]) {
      const img = new Image();
      img.src = VENUE_PHOTOS[(index + by + N) % N].lg.src;
    }
  }, [isOpen, index]);

  function onTileClick(e: MouseEvent<HTMLAnchorElement>, i: number) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const d = dialog.current;
    if (!d || typeof d.showModal !== "function") return; // no <dialog>: the link opens the photo
    e.preventDefault();
    opener.current = i;
    setIndex(i);
    setIsOpen(true);
    d.showModal();
  }

  // Every way of closing (Esc, Close, a click outside the photo) ends here.
  function onClose() {
    setIsOpen(false);
    tiles.current[opener.current]?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  }

  // A click on the dialog itself, the stage around the photo or the top bar's empty space
  // (beside Close) closes. Not the Previous / Next bar: a click that just misses Next there
  // would otherwise close the gallery instead of moving on.
  function onDialogClick(e: MouseEvent<HTMLDialogElement>) {
    const t = e.target as HTMLElement;
    if (t === e.currentTarget || t.dataset.backdrop !== undefined) close();
  }

  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    swipe.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }
  function onTouchEnd(e: TouchEvent) {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }

  return (
    <>
      <div className={`${css.wrap} mt-8`}>
        <div className={css.mosaic}>
          {VENUE_PHOTOS.map((p, i) => {
            const lead = i === 0;
            const place = {
              "--pc": gridLine(p.phone[0], p.phone[1]),
              "--pr": gridLine(p.phone[2], p.phone[3]),
              "--wc": gridLine(p.wide[0], p.wide[1]),
              "--wr": gridLine(p.wide[2], p.wide[3]),
            } as CSSProperties;
            return (
              <a
                key={p.id}
                ref={(el) => { tiles.current[i] = el; }}
                href={p.lg.src}
                aria-haspopup="dialog"
                onClick={(e) => onTileClick(e, i)}
                className={css.tile}
                style={place}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.sm.src}
                  srcSet={`${p.sm.src} ${p.sm.w}w, ${p.lg.src} ${p.lg.w}w`}
                  sizes={lead ? SIZES_LEAD : SIZES_TILE}
                  width={p.sm.w}
                  height={p.sm.h}
                  alt={p.alt}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: p.focus }}
                />
              </a>
            );
          })}
        </div>
      </div>
      <p className="text-mono text-[0.58rem] text-white/55 mt-3">Tap or click a photo to see it larger</p>

      <dialog
        ref={dialog}
        aria-label="Venue photos"
        className={css.lightbox}
        onClose={onClose}
        onClick={onDialogClick}
        onKeyDown={onKeyDown}
      >
        <div className={css.bar} data-backdrop="">
          <p className={css.caption} aria-live="polite">
            <span className={css.count}>{index + 1} / {N}</span>
            <span className={css.captionText}>{photo.caption}</span>
          </p>
          <button type="button" className={css.btn} onClick={close}>
            Close
          </button>
        </div>
        <div className={css.stage} data-backdrop="" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {isOpen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.lg.src} width={photo.lg.w} height={photo.lg.h} alt={photo.alt} decoding="async" />
          )}
        </div>
        <div className={`${css.bar} ${css.steps}`}>
          <button type="button" className={css.btn} onClick={() => step(-1)}>
            Previous
          </button>
          <button type="button" className={css.btn} onClick={() => step(1)}>
            Next
          </button>
        </div>
      </dialog>
    </>
  );
}
