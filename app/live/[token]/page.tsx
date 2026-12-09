import { redirect } from 'next/navigation'

/* extonsports.com/live/<token> — the emailed day link (2026-11-09 to 2026-12-09).
   ──────────────────────────────────────────────────────────────────────────────
   Since 2026-12-09 the stream is open at /live itself (Aniket: "put the stream up directly
   on extonsports.com/live via the youtube page"; app/live/LiveWatch.tsx). Links already sent
   still land on the picture: every token, old or new, valid or not, goes to /live. */

export const dynamic = 'force-dynamic'

export default function OldWatchLink() {
  redirect('/live')
}
