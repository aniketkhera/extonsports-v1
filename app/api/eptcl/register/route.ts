import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import {
  EPTCL_DEADLINE_LABEL, EPTCL_FEE_DOLLARS, EPTCL_NAME, EPTCL_SHORT, EPTCL_SPORT, EPTCL_ZELLE,
  eptclPayUrl, formatUsPhone, parseRegistration, registrationOpen, type Registration,
  payNote,
} from '@/lib/eptcl'
import { CONTACT_EMAIL, CONTACT_PHONE } from '@/lib/legal'

// POST /api/eptcl/register — a team signs up for the Exton Premier League 2027 (tennis
// cricket) from extonsports.com/epl (/eptcl from 9 Dec 2026, /tcl from 10 Dec: both now
// redirect there; this route stayed where it was). 2026-12-09.
//
// WHAT HAPPENS, AND WHY IN THIS SHAPE:
//
//   1. VALIDATE here (lib/eptcl.ts): team, contact name, email, US phone. The deadline is
//      checked before the body is read, like /api/apply. Team and name may not carry a link,
//      an email address, a domain or a phone number, because the confirmation repeats them
//      to whatever address was typed.
//   2. RECORD IT TWICE, so no single failure can lose a team:
//        a. through the platform's /api/public/enquiry, as the badminton "Learn more" form
//           does (../../enquiry/route.ts): a thread in Exton Messages under the contact's
//           number, marked "[Web enquiry · EPL 2027 · …]", and a text to the Exton handset;
//        b. a notice email to the club (EPTCL_NOTIFY_EMAIL, default aniket@extonsports.com).
//      (b) exists because (a) can answer 200 with nothing filed: its per-phone limit allows 2
//      enquiries an hour and then answers success silently (enquiry/route.ts) — and "Register
//      another team" makes a captain's THIRD team in an hour an ordinary case — and it does not
//      fail the request when its own insert fails. So success to the visitor is promised on
//      "(a) said filed OR (b) was sent", never on (a) alone.
//   3. CONFIRM to the contact by email (best effort): what they entered, and both ways to pay
//      — the card link and Exton Sports Center's Zelle QR. Its subject carries nothing the
//      visitor typed. The answer says whether it went, so the page never claims an email that
//      was not sent.
//
// Sent as noreply@extonsports.com, as the old /live link mail was: Exton's mail comes from its own
// domain (Aniket, 2026-10-21), not the platform's shared orangish.io sender.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const API_BASE = (process.env.ORANGISH_API_BASE || 'https://app.orangish.io').replace(/\/$/, '')
const NOTIFY_EMAIL = process.env.EPTCL_NOTIFY_EMAIL || 'aniket@extonsports.com'
const FROM = 'Exton Sports Center <noreply@extonsports.com>'
// Absolute, for the Zelle QR image in the email: mail clients need a full URL.
const SITE = 'https://www.extonsports.com'
const MAX_BYTES = 4 * 1024
const PLATFORM_TIMEOUT_MS = 10_000
const EMAIL_TIMEOUT_MS = 8_000

/* Brakes, per serverless instance (instances do not share them, so they slow one client
   hammering one instance; they are not a guarantee). A count and a window start per key —
   a rejected request costs O(1) — and expired keys are swept rather than the whole map
   cleared. Per IP: 5 sign-ups in 10 minutes. Per recipient: 3 confirmation emails a day, so
   the form cannot be turned on one inbox. */
type Window = { start: number; n: number }
function makeBrake(limit: number, windowMs: number) {
  const map = new Map<string, Window>()
  return (key: string, now = Date.now()): boolean => {
    const w = map.get(key)
    if (!w || now - w.start >= windowMs) {
      if (map.size >= 5000) for (const [k, v] of map) if (now - v.start >= windowMs) map.delete(k)
      map.set(key, { start: now, n: 1 })
      return false
    }
    w.n += 1
    return w.n > limit
  }
}
const ipOver = makeBrake(5, 10 * 60_000)
const recipientOver = makeBrake(3, 24 * 60 * 60_000)

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** One email through Resend, with a timeout (the SDK's fetch has none). true only if Resend accepted it. */
async function sendMail(msg: { to: string; replyTo: string; subject: string; html: string; text: string }, what: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error(`[eptcl] RESEND_API_KEY missing; ${what} not sent`)
    return false
  }
  const send = new Resend(apiKey).emails
    .send({ from: FROM, to: [msg.to], replyTo: msg.replyTo, subject: msg.subject, html: msg.html, text: msg.text })
    .then(({ error }) => {
      if (error) console.error(`[eptcl] ${what} failed`, error.message)
      return !error
    })
    .catch((err: unknown) => {
      console.error(`[eptcl] ${what} threw`, err instanceof Error ? err.message : err)
      return false
    })
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => {
    console.error(`[eptcl] ${what} timed out`)
    resolve(false)
  }, EMAIL_TIMEOUT_MS))
  return Promise.race([send, timeout])
}

function detailRows(r: Registration): [string, string][] {
  return [
    ['Team', r.team],
    ['Primary contact', r.name],
    ['Email', r.email],
    ['Phone', formatUsPhone(r.phone)],
  ]
}

function table(rows: [string, string][]) {
  return rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5A6674;font:600 12px system-ui;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;color:#0A1019;font:15px system-ui">${esc(v)}</td></tr>`)
    .join('')
}

/** The club's own copy of every sign-up — the record that does not depend on the platform. */
function clubNotice(r: Registration, filed: string) {
  const rows = detailRows(r)
  return {
    to: NOTIFY_EMAIL,
    replyTo: r.email,
    subject: `${EPTCL_SHORT} sign-up: ${r.team}`,
    html: `<div style="max-width:600px;font-family:system-ui,-apple-system,sans-serif;color:#0A1019">
      <h1 style="font:700 20px system-ui;margin:0 0 12px">${esc(EPTCL_SHORT)} sign-up: ${esc(r.team)}</h1>
      <table style="border-collapse:collapse;margin:0 0 16px">${table(rows)}</table>
      <p style="font:14px/1.5 system-ui;color:#3E4A58;margin:0">Exton Messages: ${esc(filed)}. The contact was shown the $${EPTCL_FEE_DOLLARS} card link and the Exton Zelle QR. Reply to this email to reach them.</p>
    </div>`,
    text: [`${EPTCL_SHORT} sign-up: ${r.team}`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', `Exton Messages: ${filed}.`].join('\n'),
  }
}

/** The contact's confirmation, with both ways to pay. Nothing they typed is in the subject. */
function confirmation(r: Registration, payUrl: string) {
  const rows = detailRows(r)
  return {
    to: r.email,
    replyTo: CONTACT_EMAIL,
    // With the sport, or "EPL" reads as football in a list of mail.
    subject: `${EPTCL_SHORT} ${EPTCL_SPORT.toLowerCase()}: registration received`,
    html: `<div style="max-width:600px;margin:0 auto;font-family:system-ui,-apple-system,sans-serif;color:#0A1019">
    <p style="font:600 12px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#CE5718;margin:0 0 6px">Exton Sports Center · ${esc(EPTCL_SPORT)}</p>
    <h1 style="font:700 22px system-ui;margin:0 0 14px">${esc(EPTCL_NAME)}: registration received</h1>
    <p style="font:15px/1.55 system-ui;margin:0 0 16px">Thanks, ${esc(r.name)}. We have your registration for <b>${esc(r.team)}</b>:</p>
    <table style="border-collapse:collapse;margin:0 0 20px">${table(rows)}</table>
    <p style="font:15px/1.55 system-ui;margin:0 0 16px">Next, pay the <b>$${EPTCL_FEE_DOLLARS} entry fee</b> by <b>${esc(EPTCL_DEADLINE_LABEL)}</b>, by card or Zelle.</p>
    <p style="font:600 12px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#5A6674;margin:0 0 8px">By card</p>
    <p style="margin:0 0 22px"><a href="${esc(payUrl)}" style="display:inline-block;background:#F89B72;color:#0A1019;text-decoration:none;font:700 14px system-ui;letter-spacing:.08em;text-transform:uppercase;padding:12px 22px">Pay $${EPTCL_FEE_DOLLARS} by card</a></p>
    <p style="font:600 12px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#5A6674;margin:0 0 8px">By Zelle</p>
    <table style="border-collapse:collapse;margin:0 0 22px"><tr>
      <td style="padding:0 16px 0 0;vertical-align:top"><img src="${SITE}${EPTCL_ZELLE.qrPng}" width="120" height="120" alt="Zelle QR code" style="display:block;border:1px solid #E2E8EE"></td>
      <td style="vertical-align:top;font:15px/1.55 system-ui">Scan in your banking app to pay <b>${esc(EPTCL_ZELLE.name)}</b> ($${EPTCL_FEE_DOLLARS}), or search Zelle for <b>${esc(EPTCL_ZELLE.tag)}</b>. In the memo, put <b>${esc(payNote(r.team))}</b> so we can match your payment.</td>
    </tr></table>
    <p style="font:14px/1.55 system-ui;color:#3E4A58;margin:0 0 6px">The league starts Saturday, January 16, 2027, with finals on March 20–21. Every match is scored live on CricClubs, and every player gets a free T-shirt at their first match.</p>
    <p style="font:14px/1.55 system-ui;color:#3E4A58;margin:0">Questions? Call or text ${esc(CONTACT_PHONE)}, or reply to this email.</p>
  </div>`,
    text: [
      `${EPTCL_NAME} (${EPTCL_SPORT.toLowerCase()}): registration received`,
      '',
      `Thanks, ${r.name}. We have your registration for ${r.team}.`,
      ...rows.map(([k, v]) => `${k}: ${v}`),
      '',
      `Next, pay the $${EPTCL_FEE_DOLLARS} entry fee by ${EPTCL_DEADLINE_LABEL}, by card or Zelle.`,
      `By card: ${payUrl}`,
      `By Zelle: pay ${EPTCL_ZELLE.name} (search Zelle for ${EPTCL_ZELLE.tag}) and put "${payNote(r.team)}" in the memo.`,
      '',
      'Every player gets a free T-shirt at their first match.',
      '',
      `Questions? Call or text ${CONTACT_PHONE}, or reply to this email.`,
    ].join('\n'),
  }
}

type Filing =
  | { kind: 'filed' }
  | { kind: 'refused'; status: number; error?: string }
  | { kind: 'uncertain' }

/** Files the sign-up in Exton Messages through the platform (which texts the handset too). */
async function fileInInbox(r: Registration): Promise<Filing> {
  try {
    const res = await fetch(`${API_BASE}/api/public/enquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: r.name,
        email: r.email,
        phone: r.phone,
        sport: EPTCL_SHORT,
        // The handset text shows name, phone and email from the template and cuts the rest at
        // 140 characters, so the team leads.
        message: `Team: ${r.team}\n${EPTCL_SHORT} ${EPTCL_SPORT.toLowerCase()} sign-up. Card link and Exton Zelle QR sent by email.`,
        company: '',
      }),
      // This call sends a text, so a timeout is ambiguous — it may well have been filed.
      signal: AbortSignal.timeout(PLATFORM_TIMEOUT_MS),
    })
    if (res.ok) return { kind: 'filed' }
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    return { kind: 'refused', status: res.status, error: data.error }
  } catch {
    return { kind: 'uncertain' }
  }
}

export async function POST(req: Request) {
  if (!registrationOpen()) {
    return NextResponse.json(
      { error: `Registration has closed. Please call or text ${CONTACT_PHONE}.` },
      { status: 410 },
    )
  }
  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) {
    return NextResponse.json({ error: 'That was too long. Please try again.' }, { status: 413 })
  }

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (ipOver(ip)) {
    return NextResponse.json({ error: 'Too many tries. Please wait a few minutes.' }, { status: 429 })
  }

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Could not read that. Please try again.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Could not read that. Please try again.' }, { status: 400 })
  }

  // Honeypot: hidden from people, filled by form bots. The success shape, and nothing filed.
  if (typeof body.company === 'string' && body.company.trim()) {
    return NextResponse.json({ ok: true, payUrl: eptclPayUrl(), emailed: false })
  }

  const parsed = parseRegistration(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 400 })
  }
  const r = parsed.value
  const payUrl = eptclPayUrl(r)

  // (2) Record it: the platform first, then the club's own copy, which says how the filing went.
  const filing = await fileInInbox(r)
  const filedNote =
    filing.kind === 'filed' ? 'filed (if this number had already sent 2 enquiries this hour, the platform skips it quietly)'
    : filing.kind === 'uncertain' ? 'NOT confirmed (the platform did not answer in time)'
    : `NOT filed (platform answered ${filing.status}${filing.error ? `: ${filing.error}` : ''})`
  const clubCopied = await sendMail(clubNotice(r, filedNote), 'club notice')

  if (filing.kind !== 'filed' && !clubCopied) {
    if (filing.kind === 'uncertain') {
      return NextResponse.json(
        { error: `We may have received this, but could not confirm it. Please call or text ${CONTACT_PHONE} before trying again.` },
        { status: 503 },
      )
    }
    // A 4xx carries the platform's own useful reason ("A valid US phone number is required");
    // a 5xx says only "Something went wrong", so the visitor gets the phone number instead.
    const outage = filing.status >= 500
    return NextResponse.json(
      { error: (!outage && filing.error) || `Could not register that just now. Please call or text ${CONTACT_PHONE}, or email ${CONTACT_EMAIL}.` },
      { status: outage ? 502 : filing.status },
    )
  }

  // (3) Confirm to the contact; best effort, and at most 3 a day to one address.
  const emailed = recipientOver(r.email) ? false : await sendMail(confirmation(r, payUrl), 'confirmation')
  return NextResponse.json({ ok: true, payUrl, emailed })
}
