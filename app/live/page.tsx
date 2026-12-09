import type { Metadata } from 'next'
import LiveWatch from './LiveWatch'

/* extonsports.com/live — the stream, open. 2026-12-09.
   ──────────────────────────────────────────────────────────────────────────────
   Aniket, 2026-12-09: "we have that mechanism for live that asks for emails - change that -
   put the stream up directly on extonsports.com/live via the youtube page. ive waivers from
   all the parents of the PBA and CCCA kids." Until then this page was a door: an email form
   (LiveGate) that sent a day link to /live/<token>, the only route to the picture (2026-11-09).
   Now it IS the picture (LiveWatch: on air → the player; off air → the next session and the
   auto-switch; can't tell → says so). The old links redirect here.

   ⚠️ STILL NOINDEX. Open to anyone with the address, but a page of video of children has no
   business in a search result. */
export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Watch live',
  description: 'Watch coaching sessions at Exton Sports Center live.',
  alternates: { canonical: '/live' },
  robots: { index: false, follow: false, nocache: true },
}

export default function LivePage() {
  return <LiveWatch />
}
