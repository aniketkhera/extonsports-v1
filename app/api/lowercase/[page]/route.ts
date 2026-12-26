// GET /EPL, /Calendar, /SquashOpenPlay … → the same page in lowercase
// ---------------------------------------------------------------------------
// A page's address answers only in its own lowercase letters, so extonsports.com/EPL was a
// 404 while flyers and the live stream say "EPL" (Aniket, 2026-12-26: "Yes, fix it").
//
// This cannot be a rule in next.config.ts's redirects(): those match in ANY capitals, and run
// before the pages, so /EPL -> /epl would also match /epl and loop. rewrites() run AFTER the
// pages, so /epl is answered by its page and only the other spellings ever reach this route.
//
// Only the pages named here (the same list as the rewrites; lib/any-capitals.test.mjs holds the
// two together), so the address can never be used to send anyone somewhere else.
const PAGES = new Set(['epl', 'calendar', 'squashopenplay', 'court-packs', 'ball-machine', 'field-video'])

export async function GET(req: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page } = await params
  if (!PAGES.has(page)) return new Response('Not found', { status: 404 })
  // 307, not a 308 a browser would keep for good. The query is carried (?utm_source=…), and a
  // browser carries the fragment itself (/EPL#register).
  return new Response(null, { status: 307, headers: { Location: `/${page}${new URL(req.url).search}` } })
}
