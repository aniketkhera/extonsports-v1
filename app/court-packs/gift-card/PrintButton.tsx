"use client";

/* "Print this card", 2026-12-17 — the browser's own print dialog (page.tsx's print CSS lays the
   card out on one US Letter page). A button, not a link: it goes nowhere. */
export default function PrintButton({ label, className }: { label: string; className: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {label}
    </button>
  );
}
