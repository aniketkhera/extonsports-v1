import { NextResponse } from "next/server";
import { SQUASH_OPEN_PLAY_PROGRAMME } from "@/lib/squash-open-play";

// POST /api/squash-open-play — a registration from extonsports.com/squashopenplay. 2026-12-22.
// ---------------------------------------------------------------------------
// A thin SERVER-SIDE relay to the platform's POST /api/public/open-play, which files one row per
// evening (open_play_registrations) and emails the club. Same rule as ../enquiry/route.ts: platform
// calls are server-side only, so the site needs no CORS entry, nothing is preflighted, and the
// visitor's IP never reaches the platform.
//
// Because every visitor reaches the platform from this relay's address, the platform's own per-IP
// limit cannot tell them apart. So the per-visitor brake is here (per instance: it slows one client
// hammering one instance; the platform's durable per-contact and per-programme limits are the real
// caps). Only the named keys are forwarded, and the programme is fixed here, not taken from the page.
//
// NOTHING IS SENT TO THE PERSON from here or the platform: the confirmation is the page itself.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API_BASE = (process.env.ORANGISH_API_BASE || "https://app.orangish.io").replace(/\/$/, "");
const MAX_BYTES = 4 * 1024;
const FAIL = "Could not register that. Please call or text (484) 252-2523.";

type Window = { start: number; n: number };
function makeBrake(limit: number, windowMs: number) {
  const map = new Map<string, Window>();
  return (key: string, now = Date.now()): boolean => {
    const w = map.get(key);
    if (!w || now - w.start >= windowMs) {
      if (map.size >= 5000) for (const [k, v] of map) if (now - v.start >= windowMs) map.delete(k);
      map.set(key, { start: now, n: 1 });
      return false;
    }
    w.n += 1;
    return w.n > limit;
  };
}
// Eight tries in ten minutes: room to fix a typo or add an evening, not to script the form.
const ipOver = makeBrake(8, 10 * 60_000);

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES) {
    return NextResponse.json({ error: "That is too long." }, { status: 413 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (ipOver(ip)) {
    return NextResponse.json({ error: "Too many tries. Please wait a few minutes, or call or text (484) 252-2523." }, { status: 429 });
  }

  let b: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return NextResponse.json({ error: "That is too long." }, { status: 413 });
    b = (JSON.parse(raw) ?? {}) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Could not read that. Please try again." }, { status: 400 });
  }

  const payload = {
    programme: SQUASH_OPEN_PLAY_PROGRAMME,
    eventIds: Array.isArray(b.eventIds) ? b.eventIds.slice(0, 24) : [],
    name: typeof b.name === "string" ? b.name : "",
    email: typeof b.email === "string" ? b.email : "",
    phone: typeof b.phone === "string" ? b.phone : "",
    website: typeof b.website === "string" ? b.website : "",
  };

  try {
    const res = await fetch(`${API_BASE}/api/public/open-play`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // Longer than the calendar's 5 s: a timeout here is ambiguous (the rows may well be filed), and
      // registering again is harmless (the platform answers "already"), but waiting is kinder.
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      // The platform's own words tell the visitor what to change ("That phone number does not look right").
      return NextResponse.json(
        { error: typeof data.error === "string" ? data.error : FAIL, field: typeof data.field === "string" ? data.field : undefined },
        { status: res.status },
      );
    }
    return NextResponse.json({ ok: true, evenings: Array.isArray(data.evenings) ? data.evenings : [] });
  } catch {
    // Never claim a registration that may not have happened.
    return NextResponse.json({ error: FAIL }, { status: 503 });
  }
}
