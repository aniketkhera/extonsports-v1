/* What the Share buttons on extonsports.com/tcl send, 2026-12-10 (ShareButton.tsx).

   Pure, with no imports, so lib/tcl-downloads.test.mjs runs it under node:test and checks the
   numbers in SHARE_TEXT against lib/eptcl.ts: a change to the league's facts there fails
   `npm test` until this line is updated too.

   The text carries the /tcl link itself, because a shared FILE (the video, the flyer image)
   arrives in a chat with no link of its own. */

export const SITE = "https://www.extonsports.com";

export const SHARE_TITLE = "Exton Premier Tennis Cricket League – Winter 2027";

export const SHARE_TEXT = "20 teams · 9–11 matches · $600 a team · register by Dec 31: https://www.extonsports.com/tcl";

/** The public URL of a file in public/, e.g. "/tcl/video.mp4". Always the live site's, so a
    link shared from a preview or from localhost still works for whoever receives it. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE).href;
}

/** wa.me opens WhatsApp (the app, or WhatsApp Web) with the message typed, for the sender to
    pick the chat. WhatsApp has no title field, so the title leads the message. */
export function whatsappHref(fileUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${SHARE_TITLE}\n${SHARE_TEXT}\n${fileUrl}`)}`;
}
