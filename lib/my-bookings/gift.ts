// Gift court packs, 2026-12-17 — the rules the buy form, this site's checkout relay and the
// gift card share. Pure: node:test loads it as is.
//
// Aniket, 17 Dec 2026: "design a gift pack for people who want to gift a 5 or 10 pack" →
// "Yes, build it"; on sale "until 3 Jan", then for good ("the option to gift runs forever", 17 Dec); "we should start promoting it tomorrow - 18th". The
// spec is orangish-app's (claude-scratch/gift-packs/SPEC.md, "## Website"); the platform owns
// the gift itself (court_pack_gifts, beside an ordinary pack) and every rule that matters.
//
// WHAT A GIFT IS, on this site: an ordinary pack whose HOLDER is the recipient — the buy
// form's existing email field, relabelled "Their email" — plus four things about the giving:
// their name, the giver's name and email (receipt and printable card go there), an optional
// message, and the day the platform emails the recipient. The platform prices and sells the
// pack exactly as any other; nothing here is a price.
//
// WHEN: only while the platform's offers answer says `gifts.open` (its feature
// court_pack_gifts = {from, until}, club dates, inclusive) and the club's today is on or before
// `until`. Otherwise the form shows no gift option at all, and the platform refuses one anyway.
//
// These checks mirror the platform's (lib/court-pack-gifts.ts there): a gift this site sends
// is one the platform would take, so a guest is told what to fix before Stripe, not after.
// The platform checks everything again; nothing here is trusted by anyone.

import { isEmailShape } from './guard'
import { clubDate } from '../opening'
import { PACK_GIFT_CARD_PATH } from '../booking'

/** A name on the card: 1–60 characters once trimmed (the platform's CHECK). */
export const GIFT_NAME_MAX = 60
/** The message: up to 300 characters, optional (the platform's CHECK). */
export const GIFT_MESSAGE_MAX = 300
/**
 * The message: up to 8 lines, blank ones counted. This site's own rule, not the platform's:
 * the 300 characters alone let a short note run to a dozen lines, and the card then prints on
 * two pages (review, 17 Dec 2026). Eight lines of 300 characters, under a 60-character name,
 * print on one US Letter page (gift-card.module.css, checked by printing the real page).
 */
export const GIFT_MESSAGE_LINES = 8

/** Control characters (C0, DEL, C1). */
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/g
/** Control characters other than the line feed — the message keeps its lines. */
const CONTROL_BUT_LF = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g
// Invisible formatting a card must not print — zero-width space, the LRM/RLM marks and the
// bidirectional embeddings, overrides and isolates (a name that reverses the line after it),
// the word joiner and invisible operators, the soft hyphen and the BOM. NOT the zero-width
// non-joiner and joiner (U+200C, U+200D): the joiner builds emoji such as the Santa and the
// rainbow flag, some Persian and Indic names need the non-joiner, and the platform keeps both.
// Written as \u escapes, as in lib/eptcl.ts: never the characters themselves.
const INVISIBLE = /[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g

/** A real calendar date, YYYY-MM-DD ('2026-02-30' is not one). */
export function isYmd(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

/**
 * A name as the card will print it: every run of whitespace (line breaks included) one space,
 * control and invisible characters gone, trimmed — or null when nothing is left or it is over
 * 60 characters.
 */
export function cleanGiftName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.replace(INVISIBLE, '').replace(CONTROL, ' ').replace(/\s+/g, ' ').trim()
  return s.length >= 1 && s.length <= GIFT_NAME_MAX ? s : null
}

/** Line breaks as \n, no more than one blank line in a row; control and invisible characters
 *  gone, spaces at line ends trimmed, the whole trimmed. */
function tidyMessage(v: string): string {
  return v
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE, '')
    .replace(CONTROL_BUT_LF, ' ')
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** How many lines the message is, as cleanGiftMessage counts them: 0 for none. */
export function giftMessageLines(v: unknown): number {
  if (typeof v !== 'string') return 0
  const s = tidyMessage(v)
  return s ? s.split('\n').length : 0
}

/**
 * The message: line breaks kept (as \n, no more than one blank line in a row), other control
 * and invisible characters gone, spaces at line ends trimmed, the whole trimmed. '' when there
 * is none; null when it is over 300 characters or 8 lines, or not text. Counted in UTF-16
 * units — an emoji counts two — which is never more than the platform's own count, so a
 * message this accepts the platform accepts too.
 */
export function cleanGiftMessage(v: unknown): string | null {
  if (v === undefined || v === null) return ''
  if (typeof v !== 'string') return null
  const s = tidyMessage(v)
  if (s.length > GIFT_MESSAGE_MAX) return null
  return s && s.split('\n').length > GIFT_MESSAGE_LINES ? null : s
}

/** The address as the platform keys it: trimmed, lower-case. */
export function normEmail(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase() : ''
}

/** The platform's `gifts` on the offers answer, as view.ts lets it through. */
export type GiftsWindow = { open: boolean; until: string }

/**
 * Whether the gift option shows: the platform says open AND the club's `today` is on or before
 * its last day. The second check is the site's own, so a page rendered from an answer cached
 * anywhere upstream can never offer a gift the day after it closed.
 */
export function giftsOpen(g: GiftsWindow | null | undefined, today: string): boolean {
  return !!g && g.open === true && isYmd(g.until) && isYmd(today) && today <= g.until
}

/** "YYYY-MM-DD" + n days. */
export function addDays(ymd: string, n: number): string {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** How the buyer picks when the recipient's email goes: today, Christmas morning, or a date. */
export type GiftWhen = 'today' | 'christmas' | 'date'

/**
 * The "Send it" choices for a club-local `today` and the gift window's last day:
 *   • today — always;
 *   • christmas — 25 Dec of today's year, only while it is still ahead (on the 25th itself,
 *     "Today" is the same day) and not after `until`;
 *   • date — any day from today to `until`, inclusive (the date field's min and max).
 * Spec (Website 1): "Today / Christmas morning (25 Dec) / pick a date ≤ gifts.until; hide past
 * options."
 */
export function giftDateChoices(today: string, until: string): { christmas: string | null; newYear: string | null; min: string; max: string } {
  const xmas = `${today.slice(0, 4)}-12-25`
  // New Year's Day (Aniket, 2026-12-17: "add two buttons - christmas and new years day"): the next
  // 1 Jan — next year's while today is in December — on the same rule as Christmas: only while it
  // is still ahead (on 1 Jan itself today IS that day) and not after `until`.
  const year = Number(today.slice(0, 4))
  const newYear = `${today.slice(5, 7) === '12' ? year + 1 : year}-01-01`
  return {
    christmas: today < xmas && xmas <= until ? xmas : null,
    newYear: today < newYear && newYear <= until ? newYear : null,
    min: today,
    max: until >= today ? until : today,
  }
}

/** The delivery date a choice means, or null (a date not picked, or outside the window). */
export function deliverOnFor(when: GiftWhen, picked: string, today: string, until: string): string | null {
  if (when === 'today') return today
  if (when === 'christmas') return giftDateChoices(today, until).christmas
  return isYmd(picked) && picked >= today && picked <= until ? picked : null
}

/** What the platform's checkout takes as `gift` (spec, Platform 4). `message` only when there is one. */
export type GiftInput = {
  recipientName: string
  fromName: string
  buyerEmail: string
  message?: string
  deliverOn: string
}

export type GiftError =
  | 'gift_recipient_name' | 'gift_from_name' | 'gift_buyer_email' | 'gift_same_email' | 'gift_message' | 'gift_date'

export type GiftParse = { ok: true; gift: GiftInput } | { ok: false; error: GiftError }

/**
 * Check a gift and return it cleaned, or the first thing wrong with it, in the form's order.
 * `holderEmail` is the recipient's address (the pack's holder). `window`, when given, bounds
 * the date: today ≤ deliverOn ≤ until (the form knows both). Without it — this site's checkout
 * relay, which has no offers answer — only the date's shape is checked here and the platform
 * decides whether it is in its window.
 *
 * The buyer's and the recipient's addresses must differ: a pack for your own address is an
 * ordinary purchase, and the platform refuses it as a gift.
 */
export function parseGift(
  raw: unknown,
  holderEmail: string,
  window?: { today: string; until: string } | null,
): GiftParse {
  const g = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const recipientName = cleanGiftName(g.recipientName)
  if (!recipientName) return { ok: false, error: 'gift_recipient_name' }
  const fromName = cleanGiftName(g.fromName)
  if (!fromName) return { ok: false, error: 'gift_from_name' }
  const buyerEmail = normEmail(g.buyerEmail)
  if (!isEmailShape(buyerEmail)) return { ok: false, error: 'gift_buyer_email' }
  if (buyerEmail === normEmail(holderEmail)) return { ok: false, error: 'gift_same_email' }
  const message = cleanGiftMessage(g.message)
  if (message === null) return { ok: false, error: 'gift_message' }
  const deliverOn = g.deliverOn
  if (!isYmd(deliverOn)) return { ok: false, error: 'gift_date' }
  if (window && (deliverOn < window.today || deliverOn > window.until)) return { ok: false, error: 'gift_date' }
  return { ok: true, gift: { recipientName, fromName, buyerEmail, ...(message ? { message } : {}), deliverOn } }
}

/**
 * The printable card's token, as the platform signs it: "<pack id>.<base64url MAC>" (spec,
 * Platform 2). Only its SHAPE is checked here — the platform verifies the MAC — so that junk in
 * ?t= is never sent anywhere.
 */
export const GIFT_TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[A-Za-z0-9_-]{16,128}$/i

export function isGiftToken(v: unknown): v is string {
  return typeof v === 'string' && GIFT_TOKEN_RE.test(v)
}

/** The card page for a token: "/court-packs/gift-card?t=…". Relative: this site's own page. */
export function giftCardPath(token: string): string {
  return `${PACK_GIFT_CARD_PATH}?t=${encodeURIComponent(token)}`
}

/**
 * The hosts a gift's "how to start" link may point at: this site, and the platform's booking
 * form (its pack mode). A card prints the link as a QR code, so anything else — another domain,
 * http, a javascript: URL, credentials, a port — is refused and the card shows no QR at all.
 */
export function startHref(v: unknown, appUrl: string): string | null {
  if (typeof v !== 'string' || v.length === 0 || v.length > 500) return null
  let u: URL
  let app: URL
  try {
    u = new URL(v)
    app = new URL(appUrl)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null
  const ok = u.hostname === 'www.extonsports.com' || u.hostname === 'extonsports.com' || u.origin === app.origin
  return ok ? u.href : null
}

/** "www.extonsports.com/my-bookings" → "extonsports.com/my-bookings": what a person types. */
export function shortUrl(href: string): string {
  const u = new URL(href)
  const host = u.hostname.replace(/^www\./, '')
  return u.pathname === '/' ? host : `${host}${u.pathname.replace(/\/$/, '')}`
}

/** The club's today, YYYY-MM-DD (America/New_York) — lib/opening.ts clubDate, in the browser too. */
export function clubToday(now: Date = new Date()): string {
  return clubDate(now)
}
