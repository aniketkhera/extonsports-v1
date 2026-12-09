import { nextWords, upcomingStream } from '@/lib/live/next'
import { clubDay } from '@/lib/live/token'
import OffAirRefresh from '@/app/components/OffAirRefresh'
import { embedUrl, onAir } from '@/lib/live/youtube'
import { LIVE_COPY } from '@/app/components/live-pure'
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_E164 } from '@/lib/legal'

/* The live picture, open to anyone at extonsports.com/live. 2026-12-09.
   ──────────────────────────────────────────────────────────────────────────────
   Aniket, 2026-12-09: "we have that mechanism for live that asks for emails - change that -
   put the stream up directly on extonsports.com/live via the youtube page. ive waivers from
   all the parents of the PBA and CCCA kids." So the emailed day link (2026-11-09) is gone
   from the way in: /live renders this directly, and /live/<token> (links already in inboxes)
   redirects here. The email form (LiveGate) and /api/live/request are left in the code, not
   rendered — putting <LiveGate /> back on /live restores the old door.

   This is the day-link page's body (app/live/[token]/page.tsx until 2026-12-09) without the
   token: the same three honest endings — on air, off air (with the next session and the
   auto-switch), and "we can't tell" — and the same full-bleed player. The page is still
   NOINDEX (app/live/page.tsx). */

/** Under the picture, in place of "keep your link to yourself" (there is no link now). */
const LIVE_OPEN_NOTE =
  'Please don’t record or re-share this stream. It shows children at their coaching session.'

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-[72rem] px-5 pt-10 pb-20 sm:px-8">{children}</main>
}

function Problem({
  title,
  body,
  children,
}: {
  title: string
  body: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <Shell>
      <div className="max-w-[34rem] border-l-2 border-[var(--color-line-2)] bg-[var(--color-ink)] px-6 py-6">
        <p className="text-white text-[1.15rem] font-semibold leading-snug">{title}</p>
        {children}
        <p className="mt-3 text-white/55 text-[0.95rem] leading-relaxed">{body}</p>
      </div>
    </Shell>
  )
}

export default async function LiveWatch() {
  const air = await onAir()

  if (air.state === 'unknown') {
    console.error('[live] could not read the broadcast: %s', air.why)
    return (
      <Problem title={LIVE_COPY.unknown} body={LIVE_COPY.unknownMore}>
        <OffAirRefresh />
      </Problem>
    )
  }
  if (air.state === 'off_air') {
    /* 2026-11-13: say when the next session is, and come to the picture by itself when it
       starts. (Behind the day link until 2026-12-09; on /live itself since.) */
    const words = nextWords(await upcomingStream(), clubDay())
    return (
      <Problem
        title={LIVE_COPY.offAir}
        body={
          <>
            {LIVE_COPY.offAirMore}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-ember)] hover:text-white transition-colors">
              {CONTACT_EMAIL}
            </a>{' '}
            {LIVE_COPY.offAirOr}{' '}
            {/* nowrap so "(484)" and "252-2523" never part, as in the bookings toast. */}
            <a href={`tel:${CONTACT_PHONE_E164}`} className="whitespace-nowrap text-[var(--color-ember)] hover:text-white transition-colors">
              {CONTACT_PHONE}
            </a>
            .
          </>
        }
      >
        <OffAirRefresh />
        {words ? (
          <div className="mt-4 border-l-2 border-[var(--color-ember)] pl-4">
            <p className="text-white text-[1rem] font-semibold leading-snug">{words.headline}</p>
            {words.lines.map(line => (
              <p key={line} className="mt-1 text-white/75 text-[0.95rem] leading-relaxed">
                {line}
              </p>
            ))}
          </div>
        ) : null}
        <p className="mt-4 text-mono text-[0.62rem] tracking-[0.14em] text-white/40">
          {LIVE_COPY.autoSwitch.toUpperCase()}
        </p>
      </Problem>
    )
  }

  /* ⚠️ THE ON-AIR VIEW DOES NOT USE <Shell>. A parent watches this on a phone held
     sideways, and Shell's max-w-[72rem] plus side padding left the picture floating in a
     black margin on every side (reported 2026-11-09, with a screenshot). The player below
     is full-bleed and sized to the LARGER of what the viewport allows in each direction, so
     it fills whichever dimension runs out first. Some letterboxing against a ~2.2:1 phone
     screen is unavoidable for a 16:9 picture - that is the shape of the content, not a bug
     - but none of it is now our own padding. */
  return (
    <main className="w-full pb-16">
      {/* ⚠️ THE TITLE IS OVERLAID ON THE PICTURE, NOT ABOVE IT.
          A row above the player steals height, and on a phone held sideways height is the
          scarce axis: 4.5rem of heading cost 108px of picture width at 915x412, because a
          16:9 box shrinks in BOTH directions when you take height from it. Overlaid, the
          player gets the whole viewport and the title sits on the black the video letterboxes
          into. Same reason every video app does this. */}
      <div className="relative mx-auto w-full" style={{ width: 'min(100%, calc(100dvh * 16 / 9))' }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-baseline gap-x-3 gap-y-1 bg-gradient-to-b from-black/80 to-transparent px-4 pt-3 pb-8 sm:px-6">
          <span className="inline-flex items-center gap-2 text-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-ember)]">
            <span
              aria-hidden="true"
              className="inline-block h-[7px] w-[7px] rounded-full bg-[var(--color-ember)]"
            />
            ON AIR
          </span>
          <h1 className="text-white font-semibold leading-tight text-[clamp(1rem,2.6vw,1.5rem)] drop-shadow">
            {air.title}
          </h1>
        </div>

        <div
          className="w-full overflow-hidden bg-black"
          style={{ aspectRatio: '16 / 9' }}
        >
          <iframe
            src={embedUrl(air.videoId)}
            title={air.title}
            className="h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>

      <p className="mx-auto mt-5 max-w-[46rem] px-4 text-white/45 text-[0.84rem] leading-relaxed sm:px-8">
        {LIVE_OPEN_NOTE}
      </p>
    </main>
  )
}
