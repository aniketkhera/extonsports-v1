import { clientIp, hit, isEmailShape, readJsonBody } from '@/lib/my-bookings/guard'
import { json, refuseCrossSite } from '@/lib/my-bookings/http'
import { packEmailQuote } from '@/lib/my-bookings/platform'

// POST /api/court-packs/email-quote {email} — what ONE address pays for the court packs,
// 2026-12-09. Aniket, of a buyer promised a $125 squash 5-pack against the public $200: "Set it
// up so that when he enters his email id, the price changes to $125", and, told it breaks the
// 2026-10-18 rule for those addresses (the page never reacts to the address typed), "Show $125
// on email". The buy form asks this a moment after the email field holds an address; the
// platform answers {prices: []} for every address without a personal price, so nothing here or
// there says whether an address has an account or a pack.
//
// The site prices nothing: the checkout sends the address, and the platform prices the pending
// pack from it (orangish-app cp_apply_personal_price). A failure here only means the form shows
// the list price — Stripe's page then shows (and charges) the platform's price.
//
// The guards in the house order: refuseCrossSite → readJsonBody (4 KB) → the per-IP limit →
// the address's shape → the platform. 30 per 10 minutes per IP (the platform's own limit).
// Answers: 200 {prices} | 200 {prices: []} when the platform cannot be asked or answers
// something unreadable (the list prices stand) | 400 {error:'bad_email'} | 403 | 429.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 10

export async function POST(req: Request) {
  const refused = refuseCrossSite(req)
  if (refused) return refused

  const body = await readJsonBody(req)
  if (!body) return json({ error: 'bad_request' }, 400)

  const ip = clientIp(req)
  if (hit(`emailprice:${ip}`, 30, 10 * 60_000)) return json({ error: 'slow_down' }, 429)

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!isEmailShape(email)) return json({ error: 'bad_email' }, 400)

  const view = await packEmailQuote(email, ip)
  return json(view ?? { prices: [] })
}
