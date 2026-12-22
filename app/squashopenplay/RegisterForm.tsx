"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LEGAL_NAME } from "@/lib/legal";
import { eveningParts, eveningPrice, localDate, SOP, type Evening } from "@/lib/squash-open-play";

/* The squash open play registration form (app/squashopenplay/page.tsx), 2026-12-22. A person picks one
   or more evenings and gives a name and an email, a phone, or both (Aniket: "register with their email
   id and/or phone"). Posts same-origin to /api/squash-open-play, which relays to the platform; the
   platform files one row per evening and emails the club. Client checks are guardrails only: the
   platform re-validates every field.

   NOTHING IS EMAILED OR TEXTED TO THE PERSON, so the success panel is their confirmation and says so.
   CONSENT IS PHONE OR EMAIL, NOT TEXT, as on the EPL form (app/eptcl/RegisterForm.tsx): the site's /sms
   page, which the A2P filing quotes, says a person agrees to texts only by texting or calling first.

   Accessibility: after a failed submit, focus goes to the first thing to fix, which points at the error
   with aria-describedby; after a successful one, focus goes to the success heading. */

type Field = "evenings" | "name" | "email" | "phone" | "contact";
/* The platform never says "already" to the public (a repeat reads as registered, so nobody can ask
   whether a person is on the list); 'failed' is an evening not filed after an error partway. */
type Result = { id: string; start: string; end: string; outcome: "registered" | "unavailable" | "failed" };

const INPUT =
  "w-full bg-[var(--color-ink-2)] border border-[var(--color-line-2)] focus:border-[var(--color-ember)] text-white placeholder:text-[var(--color-muted)] px-3.5 py-3 text-[1rem] outline-none transition-colors";
const INPUT_BAD = "!border-red-500";
const LABEL = "block text-mono text-[0.62rem] text-white/60 mb-1.5";
const ERROR_ID = "sop-error";

/** Mon/Wed/Fri evenings in rows, one row per week (the Monday of each evening's week, in club time). */
function byWeek(evenings: Evening[]): Evening[][] {
  const weeks = new Map<string, Evening[]>();
  for (const e of evenings) {
    const d = new Date(`${localDate(e.start)}T12:00:00Z`);
    const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
    weeks.set(monday, [...(weeks.get(monday) || []), e]);
  }
  return [...weeks.values()];
}

export default function RegisterForm({ evenings, phone, phoneHref }: { evenings: Evening[] | null; phone: string; phoneHref: string }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [error, setError] = useState("");
  const [bad, setBad] = useState<Field | null>(null);
  const [done, setDone] = useState<null | { results: Result[]; name: string }>(null);
  // Bumped on every failed submit, so the same error twice still moves focus and is announced again.
  const [attempt, setAttempt] = useState(0);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const weeks = useMemo(() => byWeek(evenings || []), [evenings]);

  useEffect(() => {
    if (done) successHeading.current?.focus();
  }, [done]);

  useEffect(() => {
    if (!bad) return;
    const id = bad === "evenings" ? "sop-evenings" : bad === "contact" ? "sop-email" : `sop-${bad}`;
    document.getElementById(id)?.focus();
  }, [bad, error, attempt]);

  if (!evenings || !evenings.length) {
    return (
      <div className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-6" role="status">
        <p className="text-white text-[1.05rem]">
          {evenings ? "There are no evenings open for registration right now." : "We couldn't load the evenings just now."}
        </p>
        <p className="text-white/70 text-[0.95rem] mt-2">
          To register, call or text{" "}
          <a href={phoneHref} className="text-[var(--ember-ink)] underline whitespace-nowrap">{phone}</a>{" "}
          with your name and the evening you&rsquo;re coming.
        </p>
      </div>
    );
  }

  if (done) {
    const got = done.results.filter((r) => r.outcome === "registered");
    const gone = done.results.filter((r) => r.outcome === "unavailable");
    const failed = done.results.filter((r) => r.outcome === "failed");
    const line = (r: Result) => {
      const { day, time } = eveningParts(r);
      return <li key={r.id} className="text-white text-[1rem]"><b>{day}</b> <span className="text-white/70">· {time}</span></li>;
    };
    return (
      <div className="border border-[var(--color-ember)] bg-[var(--color-ink)] p-6">
        <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Registration received</p>
        <h3
          ref={successHeading}
          tabIndex={-1}
          className="text-cond text-white uppercase mt-2 outline-none"
          style={{ fontSize: "clamp(1.6rem,4vw,2.2rem)", lineHeight: 1 }}
        >
          You&rsquo;re registered, {done.name.split(" ")[0]}
        </h3>
        <ul className="mt-4 space-y-1.5">{[...got].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).map(line)}</ul>
        {failed.length > 0 && (
          <p className="text-white/80 text-[0.9rem] mt-3">
            {failed.length === 1 ? "One more evening" : `${failed.length} more evenings`} could not be registered just now. Please try again for{" "}
            {failed.length === 1 ? "it" : "them"}, or call or text <a href={phoneHref} className="text-[var(--ember-ink)] underline whitespace-nowrap">{phone}</a>.
          </p>
        )}
        {gone.length > 0 && (
          <p className="text-white/70 text-[0.9rem] mt-3">
            {gone.length === 1 ? "One evening you picked is" : `${gone.length} evenings you picked are`} no longer open, so we didn&rsquo;t register you for {gone.length === 1 ? "it" : "them"}.
          </p>
        )}
        <p className="text-white/75 text-[0.98rem] leading-relaxed mt-4">
          {SOP.time} on {SOP.courts.toLowerCase()}. Bring your own racket and clean, non-marking shoes.
        </p>
        <p className="text-white/65 text-[0.88rem] leading-relaxed mt-3">
          We don&rsquo;t send a confirmation email or text, so keep this page or take a screenshot. To change or cancel, call or text{" "}
          <a href={phoneHref} className="text-[var(--ember-ink)] underline whitespace-nowrap">{phone}</a>.
        </p>
        <button
          type="button"
          onClick={() => { setDone(null); setPicked(new Set()); setError(""); setBad(null); }}
          className="mt-4 text-mono text-[0.62rem] text-white/65 hover:text-[var(--ember-ink)] underline"
        >
          Register for more evenings
        </button>
      </div>
    );
  }

  function toggle(id: string) {
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBad(null);
    const fd = new FormData(e.currentTarget);
    const payload = {
      eventIds: (evenings || []).map((x) => x.id).filter((id) => picked.has(id)),
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      website: String(fd.get("website") || ""),
    };
    const fail = (f: Field, msg: string) => { setBad(f); setError(msg); setAttempt((n) => n + 1); };
    if (!payload.eventIds.length) return fail("evenings", "Please pick at least one evening.");
    if (!payload.name) return fail("name", "Please give your name.");
    if (!payload.email && !payload.phone) return fail("contact", "Please give an email address or a phone number, or both.");
    setState("sending");
    try {
      let res: Response;
      try {
        res = await fetch("/api/squash-open-play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        throw new Error(`We couldn't reach the server. Please try again, or call or text ${phone}.`);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const f = data?.field as Field | undefined;
        if (f && ["evenings", "name", "email", "phone", "contact"].includes(f)) setBad(f);
        throw new Error(data?.error || `Could not register that. Please call or text ${phone}.`);
      }
      const results: Result[] = Array.isArray(data.evenings) ? data.evenings : [];
      // Never show "You're registered" unless an evening was (review, 2026-12-22).
      if (!results.some((r) => r.outcome === "registered")) {
        throw new Error(`We couldn't confirm that registration. Please call or text ${phone}.`);
      }
      setDone({ results, name: payload.name.replace(/\s+/g, " ") });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setAttempt((n) => n + 1);
    } finally {
      setState("idle");
    }
  }

  const field = (f: Exclude<Field, "evenings" | "contact">) => ({
    className: `${INPUT} ${bad === f || (bad === "contact" && f !== "name") ? INPUT_BAD : ""}`,
    "aria-invalid": bad === f || (bad === "contact" && f !== "name"),
    "aria-describedby": (bad === f || (bad === "contact" && f !== "name")) && error ? ERROR_ID : undefined,
  });

  const all = evenings.map((x) => x.id);
  const allPicked = all.every((id) => picked.has(id));

  return (
    <form onSubmit={submit} noValidate className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-5 sm:p-7">
      {/* Honeypot: hidden from people, filled by bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <fieldset
        id="sop-evenings"
        tabIndex={-1}
        aria-labelledby="sop-evenings-legend"
        aria-invalid={bad === "evenings"}
        aria-describedby={bad === "evenings" && error ? ERROR_ID : undefined}
        className={`outline-none ${bad === "evenings" ? "ring-1 ring-red-500 ring-offset-4 ring-offset-[var(--color-ink)]" : ""}`}
      >
        <div className="flex items-baseline justify-between gap-3 mb-2">
          {/* Not the fieldset's first child (the Pick all button shares its row), so it names the group
             through aria-labelledby, and is a <p>, not a <legend>. */}
          <p id="sop-evenings-legend" className="text-mono text-[0.62rem] text-white/60">Pick your evenings · {SOP.time}</p>
          <button
            type="button"
            onClick={() => setPicked(allPicked ? new Set() : new Set(all))}
            className="text-mono text-[0.6rem] text-white/60 hover:text-[var(--ember-ink)] underline"
          >
            {allPicked ? "Clear" : "Pick all"}
          </button>
        </div>
        <div className="space-y-2">
          {weeks.map((week) => (
            <div key={week[0].id} className="grid grid-cols-3 gap-2">
              {week.map((ev) => {
                const { day } = eveningParts(ev);
                const price = eveningPrice(ev);
                const on = picked.has(ev.id);
                // Mon, Wed and Fri keep their own columns, so a week that starts mid-week still lines up.
                const dow = new Date(`${localDate(ev.start)}T12:00:00Z`).getUTCDay();
                const col = dow === 1 ? 1 : dow === 3 ? 2 : dow === 5 ? 3 : undefined;
                return (
                  <label
                    key={ev.id}
                    style={col ? { gridColumnStart: col } : undefined}
                    className={`flex flex-col gap-1 cursor-pointer border px-3 py-2.5 transition-colors ${on ? "border-[var(--color-ember)] bg-[var(--color-ember)]/10" : "border-[var(--color-line-2)] bg-[var(--color-ink-2)] hover:border-[var(--color-ember)]/60"}`}
                  >
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={on} onChange={() => toggle(ev.id)} className="accent-[var(--color-ember)] w-4 h-4 shrink-0" />
                      <span className="text-white text-[0.95rem] leading-tight">{day}</span>
                    </span>
                    <span className={`text-mono text-[0.58rem] pl-6 ${price.free ? "text-[var(--green-ink)]" : "text-white/55"}`}>{price.label}</span>
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      </fieldset>

      <div className="mt-5">
        <label htmlFor="sop-name" className={LABEL}>Your name</label>
        <input id="sop-name" name="name" required maxLength={100} autoComplete="name" {...field("name")} />
      </div>

      <p className="text-white/70 text-[0.88rem] mt-5">Give an email, a phone number, or both.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
        <div>
          <label htmlFor="sop-email" className={LABEL}>Email</label>
          <input id="sop-email" name="email" type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" {...field("email")} />
        </div>
        <div>
          <label htmlFor="sop-phone" className={LABEL}>Phone</label>
          <input id="sop-phone" name="phone" type="tel" maxLength={32} autoComplete="tel" placeholder="(484) 555-0123" {...field("phone")} />
        </div>
      </div>

      <p className="text-white/60 text-[0.78rem] leading-relaxed mt-5">
        By registering you agree that {LEGAL_NAME} may contact you by phone or email about open play. See our{" "}
        <a href="/privacy" className="underline hover:text-[var(--ember-ink)]">Privacy Policy</a>.
      </p>

      {error && (
        <p key={attempt} id={ERROR_ID} role="alert" className="mt-4 border border-red-500/40 bg-red-500/10 text-red-200 text-[0.9rem] px-3.5 py-2.5">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-5 w-full sm:w-auto inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] disabled:opacity-60 text-mono text-[0.75rem] px-7 py-3.5 transition-colors"
      >
        {state === "sending" ? "Registering…" : picked.size > 1 ? `Register for ${picked.size} evenings` : "Register"}
      </button>
    </form>
  );
}
