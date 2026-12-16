"use client";

/* "Share the video" / "Share the flyer" on extonsports.com/epl (/tcl until 2026-12-15), 2026-12-10.
   ──────────────────────────────────────────────────────────────────────────────────
   Aniket, 10 Dec: "with the download buttons for flyer and video, can we also add SHARE
   buttons on the website?" So teams can pass the league on, on WhatsApp or anywhere. One
   button beside each download in FlyerVideoSection.tsx; what it says is share-pure.ts's.

   A tap does the best the browser allows, in this order:
   1. Phones that can share FILES (navigator.canShare({ files })) share the file itself, the
      video or the flyer as a PNG (chat apps show an image inline, a PDF as an attachment),
      with the title and text. iOS Safari only opens the share sheet from inside the tap, and
      a 6.8 MB fetch awaited first loses it, so the file is fetched BEFORE the tap: when the
      button comes within 200 px of the viewport (or, failing that, on the first touch of it),
      and only in a browser that could share it. Never on page load for everyone, and not on
      scroll with Save-Data on. It is the same URL as the download, so the browser's cache
      serves both. If it is not in yet, the tap shares the link instead (2) rather than wait:
      a tap never does nothing.
   2. navigator.share without files: the title, the text and the file's link.
   3. No navigator.share (most desktops): a small menu under the button, WhatsApp (wa.me with
      the text and link) and Copy link (or, with no clipboard, the link selected in a box).
      Closes on a click outside or Escape.
   Cancelling the share sheet (AbortError) is silent; any other failure opens the menu (3). */

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { SHARE_TEXT, SHARE_TITLE, absoluteUrl, whatsappHref } from "./share-pure";

type Props = {
  label: string;
  /** The file in public/, the same path the download button links. */
  href: string;
  /** The name the shared file arrives under. */
  fileName: string;
  /** Its MIME type. */
  type: string;
  className: string;
};

function canShareFiles(file: File): boolean {
  try {
    return typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

function saveData(): boolean {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
}

export default function ShareButton({ label, href, fileName, type, className }: Props) {
  const url = absoluteUrl(href);
  const menuId = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  const fetchingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");

  const prefetch = useCallback(() => {
    if (fileRef.current || fetchingRef.current) return;
    if (!canShareFiles(new File([], fileName, { type }))) return;
    fetchingRef.current = true;
    fetch(href)
      .then((r) => {
        if (!r.ok) throw new Error(`${href}: ${r.status}`);
        return r.blob();
      })
      .then((blob) => {
        fileRef.current = new File([blob], fileName, { type });
      })
      .catch(() => {})
      .finally(() => {
        fetchingRef.current = false;
      });
  }, [href, fileName, type]);

  // Fetch the file once the button is near the viewport (see the header).
  useEffect(() => {
    const el = btnRef.current;
    if (!el || typeof IntersectionObserver !== "function" || saveData()) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        prefetch();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [prefetch]);

  // While the menu is open: close it on a click outside, or on Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btnRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (copy === "manual") inputRef.current?.select();
  }, [copy]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const openMenu = () => {
    setCopy("idle");
    setOpen(true);
  };

  const onClick = () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (typeof navigator.share !== "function") {
      openMenu();
      return;
    }
    // Nothing is waited on before navigator.share: it must run inside the tap (the header).
    const file = fileRef.current;
    let data: ShareData;
    if (file && canShareFiles(file)) {
      data = { title: SHARE_TITLE, text: SHARE_TEXT, files: [file] };
    } else {
      data = { title: SHARE_TITLE, text: SHARE_TEXT, url };
      prefetch();
    }
    const failed = (err: unknown) => {
      const name = (err as { name?: string } | null)?.name;
      // AbortError: the sheet was dismissed. InvalidStateError: a sheet is already open.
      if (name === "AbortError" || name === "InvalidStateError") return;
      openMenu();
    };
    try {
      navigator.share(data).catch(failed);
    } catch (err) {
      failed(err);
    }
  };

  const onCopy = async () => {
    try {
      if (typeof navigator.clipboard?.writeText !== "function") throw new Error("no clipboard");
      await navigator.clipboard.writeText(url);
      setCopy("copied");
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopy("idle"), 2000);
    } catch {
      setCopy("manual");
    }
  };

  const item =
    "block w-full text-left px-4 py-2.5 text-mono text-[0.66rem] text-white hover:bg-[var(--color-ember)]/15 focus-visible:bg-[var(--color-ember)]/15 transition-colors";

  return (
    <span ref={wrapRef} className="relative inline-block">
      <button
        ref={btnRef}
        type="button"
        onClick={onClick}
        onPointerDown={prefetch}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={`${className} cursor-pointer`}
      >
        <span className="inline-flex items-center gap-2 px-5 py-3">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
          </svg>
          {label}
        </span>
      </button>

      {open && (
        <span
          id={menuId}
          className="absolute z-30 top-full mt-2 left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 flex flex-col w-max min-w-[13rem] max-w-[calc(100vw-2rem)] py-1.5 border border-[var(--color-line-2)] bg-[var(--color-ink-2)] shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
        >
          <a href={whatsappHref(url)} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
            WhatsApp
          </a>
          <button type="button" className={`${item} cursor-pointer`} onClick={onCopy}>
            {copy === "copied" ? "Link copied" : "Copy link"}
          </button>
          {copy === "manual" && (
            <input
              ref={inputRef}
              readOnly
              value={url}
              aria-label="Link to copy"
              onFocus={(e) => e.currentTarget.select()}
              className="mx-3 my-1.5 px-2 py-1.5 w-[calc(100%-1.5rem)] min-w-[min(20rem,calc(100vw-3.5rem))] bg-[var(--color-ink)] border border-[var(--color-line-2)] text-white/90 text-[0.75rem]"
            />
          )}
          <span role="status" className="sr-only">
            {copy === "copied" ? "Link copied" : ""}
          </span>
        </span>
      )}
    </span>
  );
}
