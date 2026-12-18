/* What the Share buttons on extonsports.com/epl send, 2026-12-10 (ShareButton.tsx; the new
   name and address since 2026-12-15).

   Pure, with no imports, so lib/epl-downloads.test.mjs runs it under node:test and checks the
   numbers in SHARE_TEXT against lib/eptcl.ts: a change to the league's facts there fails
   `npm test` until this line is updated too.

   The text carries the /epl link itself, because a shared FILE (the video, the flyer image)
   arrives in a chat with no link of its own. It leads with the sport, because the name does
   not say it and some apps drop the title. */

export const SITE = "https://www.extonsports.com";

export const SHARE_TITLE = "Exton Premier League – Winter 2027";

// 2026-12-18: up to 24 teams, 11–13 matches and the Cup prize (the 24-team flyer of that day).
export const SHARE_TEXT = "Tennis cricket · up to 24 teams · 11–13 matches · $1,000 Cup prize · $600 a team · register by Dec 31: https://www.extonsports.com/epl";

/** The public URL of a file in public/, e.g. "/epl/video.mp4". Always the live site's, so a
    link shared from a preview or from localhost still works for whoever receives it. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE).href;
}

/** wa.me opens WhatsApp (the app, or WhatsApp Web) with the message typed, for the sender to
    pick the chat. WhatsApp has no title field, so the title leads the message. */
export function whatsappHref(fileUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${SHARE_TITLE}\n${SHARE_TEXT}\n${fileUrl}`)}`;
}
