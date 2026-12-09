import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import {
  EPTCL_DEADLINE_LABEL, EPTCL_FEE_DOLLARS, EPTCL_NAME, EPTCL_SHORT, EPTCL_ZELLE,
  eptclPayUrl, formatUsPhone, parseRegistration, registrationOpen, type Registration,
} from '@/lib/eptcl'
import { CONTACT_EMAIL, CONTACT_PHONE } from '@/lib/legal'

// POST /api/eptcl/register — a team signs up for the Exton Premier Tennis Cricket League
// 2027 from extonsports.com/eptcl. 2026-12-09.
//
// THREE STEPS, IN THIS ORDER, AND WHY:
//
//   1. VALIDATE here (lib/eptcl.ts): team, contact name, email, US phone. The deadline is
//      checked before the body is read, like /api/apply.
//   2. FILE IT through the platform's /api/public/enquiry, exactly as the badminton
//      "Learn more" form does (../../enquiry/route.ts): the sign-up becomes a thread in
//      Exton Messages / the Switchboard under the contact's number, marked
//      "[Web enquiry · EPTCL 2027 · …]", and the Exton handset gets a text. That row is the
//      RECORD, so the 200 is promised on it: if the platform cannot be reached we say so and
//      give the phone number, never a success the club has no copy of. Server-to-server, so
//      the visitor's IP never reaches the platform and no CORS entry is needed.
//   3. CONFIRM by email (best effort): the contact gets what they entered and their
//      prefilled pay link; the club is BCC'd (EPTCL_NOTIFY_EMAIL, default
//      aniket@extonsports.com), which is also the club's copy when the platform's per-phone
//      limit quietly drops a second sign-up from the same number within the hour. A failed
//      email never fails the request — the sign-up is already filed — and the answer says
//      whether the email went, so the page never claims one that did not.
//
// The answer carries the prefilled CARD link (the club's pay page with card chosen, which
// goes on to Stripe Checkout; no fee). The page shows it beside Exton Sports Center's Zelle
// QR as the next step, and the email carries both.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const API_BASE = (process.env.ORANGISH_API_BASE || 'https://app.orangish.io').replace(/\/$/, '')
const NOTIFY_EMAIL = process.env.EPTCL_NOTIFY_EMAIL || 'aniket@extonsports.com'
// Absolute, for the Zelle QR image in the email: mail clients need a full URL.
const SITE = 'https://www.extonsports.com'
const MAX_BYTES = 4 * 1024

/* A small per-instance brake on top of the platform's own limits. Serverless instances do
   not share it, so it only slows a single client hammering one instance — the platform's
   durable per-phone limit is the real one. It exists because step 3 sends an email to an
   address the visitor typed. */
const WINDOW_MS = 10 * 60_000
const PER_IP = 5
const hits = new Map<string, number[]>()
function throttled(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > PER_IP
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function senderAddress(from: string) {
  const m = from.match(/<([^>]+)>/)
  return (m ? m[1] : from).trim()
}

async function sendConfirmation(r: Registration, payUrl: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('[eptcl] RESEND_API_KEY missing; confirmation not sent')
    return false
  }
  const from = process.env.RESEND_FROM || 'Exton Sports <noreply@orangish.io>'
  const rows: [string, string][] = [
    ['Team', r.team],
    ['Primary contact', r.name],
    ['Email', r.email],
    ['Phone', formatUsPhone(r.phone)],
  ]
  const table = rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5A6674;font:600 12px system-ui;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;color:#0A1019;font:15px system-ui">${esc(v)}</td></tr>`)
    .join('')
  const html = `<div style="max-width:600px;margin:0 auto;font-family:system-ui,-apple-system,sans-serif;color:#0A1019">
    <p style="font:600 12px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#CE5718;margin:0 0 6px">Exton Sports Center</p>
    <h1 style="font:700 22px system-ui;margin:0 0 14px">${esc(EPTCL_NAME)}: registration received</h1>
    <p style="font:15px/1.55 system-ui;margin:0 0 16px">Thanks, ${esc(r.name)}. We have your registration for <b>${esc(r.team)}</b>:</p>
    <table style="border-collapse:collapse;margin:0 0 20px">${table}</table>
    <p style="font:15px/1.55 system-ui;margin:0 0 16px">Next, pay the <b>$${EPTCL_FEE_DOLLARS} entry fee</b> by <b>${esc(EPTCL_DEADLINE_LABEL)}</b>, by card or Zelle, with no fee.</p>
    <p style="font:600 12px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#5A6674;margin:0 0 8px">By card</p>
    <p style="margin:0 0 22px"><a href="${esc(payUrl)}" style="display:inline-block;background:#F89B72;color:#0A1019;text-decoration:none;font:700 14px system-ui;letter-spacing:.08em;text-transform:uppercase;padding:12px 22px">Pay $${EPTCL_FEE_DOLLARS} by card</a></p>
    <p style="font:600 12px system-ui;letter-spacing:.1em;text-transform:uppercase;color:#5A6674;margin:0 0 8px">By Zelle</p>
    <table style="border-collapse:collapse;margin:0 0 22px"><tr>
      <td style="padding:0 16px 0 0;vertical-align:top"><img src="${SITE}${EPTCL_ZELLE.qrPng}" width="120" height="120" alt="Zelle QR code" style="display:block;border:1px solid #E2E8EE"></td>
      <td style="vertical-align:top;font:15px/1.55 system-ui">Scan in your banking app to pay <b>${esc(EPTCL_ZELLE.name)}</b> ($${EPTCL_FEE_DOLLARS}), or search Zelle for <b>${esc(EPTCL_ZELLE.tag)}</b>. Put <b>${esc(r.team)}</b> in the memo so we can match your payment.</td>
    </tr></table>
    <p style="font:14px/1.55 system-ui;color:#3E4A58;margin:0 0 6px">The league starts Saturday, January 16, 2027, with finals on March 20–21. Every match is streamed live.</p>
    <p style="font:14px/1.55 system-ui;color:#3E4A58;margin:0">Questions? Call or text ${esc(CONTACT_PHONE)}, or reply to this email.</p>
  </div>`
  const text = [
    `${EPTCL_NAME}: registration received`,
    '',
    `Thanks, ${r.name}. We have your registration for ${r.team}.`,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `Next, pay the $${EPTCL_FEE_DOLLARS} entry fee by ${EPTCL_DEADLINE_LABEL}, by card or Zelle, with no fee.`,
    `By card: ${payUrl}`,
    `By Zelle: pay ${EPTCL_ZELLE.name} (search Zelle for ${EPTCL_ZELLE.tag}) and put ${r.team} in the memo.`,
    '',
    `Questions? Call or text ${CONTACT_PHONE}, or reply to this email.`,
  ].join('\n')

  try {
    const resend = new Resend(apiKey)
    const { error } = await resend.emails.send({
      from: `Exton Sports Center <${senderAddress(from)}>`,
      to: [r.email],
      bcc: [NOTIFY_EMAIL],
      replyTo: CONTACT_EMAIL,
      subject: `${EPTCL_SHORT}: registration received for ${r.team}`,
      html,
      text,
    })
    if (error) {
      console.error('[eptcl] confirmation failed', error.message)
      return false
    }
    return true
  } catch (err) {
    console.error('[eptcl] confirmation threw', err instanceof Error ? err.message : err)
    return false
  }
}

export async function POST(req: Request) {
  if (!registrationOpen()) {
    return NextResponse.json(
      { error: `Registration has closed. Please call ${CONTACT_PHONE}.` },
      { status: 410 },
    )
  }
  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) {
    return NextResponse.json({ error: 'That was too long. Please try again.' }, { status: 413 })
  }

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (throttled(ip)) {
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

  // (2) File it in the Exton inbox. The platform keys the thread on the phone and texts the
  // handset; its `sport` lands in the "[Web enquiry · … ]" marker and the operator's text.
  try {
    const res = await fetch(`${API_BASE}/api/public/enquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: r.name,
        email: r.email,
        phone: r.phone,
        sport: EPTCL_SHORT,
        message: `${EPTCL_SHORT} team registration\nTeam: ${r.team}\nContact: ${r.name}, ${formatUsPhone(r.phone)}, ${r.email}\nShown how to pay $${EPTCL_FEE_DOLLARS}: card link (app.orangish.io/pay/exton-sports) or the Exton Zelle QR.`,
        company: '',
      }),
      // As the enquiry proxy: this one sends a text, so a timeout is ambiguous — wait
      // rather than invite a second submission.
      signal: AbortSignal.timeout(10_000),
    })
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    if (!res.ok) {
      return NextResponse.json(
        { error: data.error || `Could not register that. Please call ${CONTACT_PHONE}.` },
        { status: res.status >= 500 ? 502 : res.status },
      )
    }
  } catch {
    return NextResponse.json(
      { error: `Could not register that just now. Please call or text ${CONTACT_PHONE}, or email ${CONTACT_EMAIL}.` },
      { status: 503 },
    )
  }

  // (3) Confirm by email; best effort.
  const emailed = await sendConfirmation(r, payUrl)
  return NextResponse.json({ ok: true, payUrl, emailed })
}
