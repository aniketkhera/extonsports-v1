// GET /mail/holiday-2026 — the holiday email's "view in browser" page (Aniket, 17 Dec 2026). The same
// HTML the mailer sends (email-html.ts says how it is made), served as a whole document: an email is
// its own page, with its own styles, so it is not wrapped in the site's layout. Static, and not for
// search engines (an offer that ends on 3 Jan should not linger in results).
import { EMAIL_HTML } from './email-html'

export const dynamic = 'force-static'

export function GET(): Response {
  return new Response(EMAIL_HTML, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'x-robots-tag': 'noindex',
      'cache-control': 'public, max-age=300, s-maxage=3600',
    },
  })
}
