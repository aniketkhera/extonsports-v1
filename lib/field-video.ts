/* The open field video, 2026-12-19: one place for its address, its files and its words, shared by
   its page (app/field-video/page.tsx), the EPL page's venue section, the home page's Field row, the
   sitemap and the test (lib/field-video.test.mjs).

   Aniket sent a phone walk-through of the field and asked to "make it look professional, change the
   voice over, add some background music, make the pic vivid", then "Add the video to the EPL page.
   Also to the field bookings page (and main site hero) against field." Sources and the rebuild
   script: ~/exton-sports-marketing/field-video-2026-12/ on orangish-home. Music and voice are made
   for it; nothing is licensed.

   /field is taken: it has redirected to the field's booking page since before this (next.config.ts),
   and is printed on paper. So the video lives at /field-video, which orangish-app's booking page links
   to (features.hall_videos.field). A new cut keeps the file name; the byte count below is checked
   against the file by the test. */

export const FIELD_VIDEO_PATH = "/field-video";
/** The booking page, opened on the whole field (next.config.ts redirects). */
export const FIELD_BOOK_PATH = "/field";

export const FIELD_VIDEO = { href: "/field-video/open-field.mp4", bytes: 13842291, seconds: 40 } as const;
/** The title card: link previews only. On a phone the player's own buttons would sit on its words. */
export const FIELD_VIDEO_POSTER = "/field-video/poster.jpg";
/** What the player shows before play: the same field, no words. */
export const FIELD_VIDEO_STILL = "/field-video/player.jpg";
export const FIELD_VIDEO_LABEL = "The open field at Exton Sports Center: a 40-second video with narration and music";

/** What the video says, as figures. */
export const FIELD_FACTS: readonly { figure: string; what: string }[] = [
  { figure: "100 ft", what: "of turf, end to end" },
  { figure: "30 ft", what: "wide, all three lanes open" },
  { figure: "18 ft", what: "high" },
  { figure: "22 yd", what: "full pitch, with a 10 to 12 step run-up" },
];
