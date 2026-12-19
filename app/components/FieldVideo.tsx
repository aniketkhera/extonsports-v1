import { FIELD_VIDEO, FIELD_VIDEO_LABEL, FIELD_VIDEO_STILL } from "@/lib/field-video";

/* The open field video's player, 2026-12-19 (lib/field-video.ts): on its own page and in the EPL
   page's venue section. Never autoplays; preload="none" because the still is its own file, so the
   13.8 MB file costs a visitor nothing until they press play. */
export default function FieldVideo({ className = "" }: { className?: string }) {
  return (
    <video
      controls
      playsInline
      preload="none"
      poster={FIELD_VIDEO_STILL}
      width={1920}
      height={1080}
      aria-label={FIELD_VIDEO_LABEL}
      className={`block w-full h-auto border border-[var(--color-line-2)] bg-black ${className}`}
    >
      <source src={FIELD_VIDEO.href} type="video/mp4" />
    </video>
  );
}
