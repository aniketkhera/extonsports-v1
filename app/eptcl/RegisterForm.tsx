"use client";

import { useEffect, useRef, useState } from "react";
import PayOptions from "./PayOptions";
import { LEGAL_NAME } from "@/lib/legal";

/* The EPTCL 2027 sign-up form (app/eptcl/page.tsx). Posts same-origin to
   /api/eptcl/register, which records the sign-up (Exton Messages and a copy to the club)
   and emails the contact both ways to pay; on success this shows them as the next step.
   Client checks are guardrails only — the route re-validates every field.

   CONSENT IS PHONE OR EMAIL, NOT TEXT (review, 2026-12-09). The site's /sms page — the wording
   the A2P campaign filing quotes — says there is no sign-up form for texts; a person agrees
   to texts only by texting or calling the club first. So this form does not ask for, or
   claim, text-message consent. Changing that is a decision about the /sms page, not a copy
   edit here.

   Accessibility: after a failed submit, focus goes to the first field to fix, which points
   at the error with aria-describedby; after a successful one, focus goes to the success
   heading, so neither keyboard nor screen-reader users are dropped on <body>. */

type Field = "team" | "name" | "email" | "phone";

const FIELD_LABEL: Record<Field, string> = {
  team: "your team name",
  name: "the primary contact's name",
  email: "an email address",
  phone: "a US phone number",
};

const INPUT =
  "w-full bg-[var(--color-ink-2)] border border-[var(--color-line-2)] focus:border-[var(--color-ember)] text-white placeholder:text-[var(--color-muted)] px-3.5 py-3 text-[1rem] outline-none transition-colors";
// A colour that is neither the focus ring (ember) nor the line colour, in both themes.
const INPUT_BAD = "!border-red-500";
const LABEL = "block text-mono text-[0.62rem] text-white/60 mb-1.5";
const ERROR_ID = "eptcl-error";

export default function RegisterForm({
  open,
  fee,
  deadline,
  phone,
  phoneHref,
}: {
  open: boolean;
  fee: number;
  deadline: string;
  phone: string;
  phoneHref: string;
}) {
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [error, setError] = useState("");
  const [bad, setBad] = useState<Field | null>(null);
  const [done, setDone] = useState<null | { team: string; email: string; payUrl: string; emailed: boolean }>(null);
  const successHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (done) successHeading.current?.focus();
  }, [done]);

  useEffect(() => {
    if (bad) document.getElementById(`eptcl-${bad}`)?.focus();
  }, [bad, error]);

  if (!open) {
    return (
      <div className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-6" role="status">
        <p className="text-white text-[1.05rem]">Online registration has closed.</p>
        <p className="text-white/70 text-[0.95rem] mt-2">
          To ask about a place, call or text{" "}
          <a href={phoneHref} className="text-[var(--ember-ink)] underline whitespace-nowrap">{phone}</a>.
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="border border-[var(--color-ember)] bg-[var(--color-ink)] p-6">
        <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Registration received</p>
        <h3
          ref={successHeading}
          tabIndex={-1}
          className="text-cond text-white uppercase mt-2 outline-none"
          style={{ fontSize: "clamp(1.6rem,4vw,2.2rem)", lineHeight: 1 }}
        >
          {done.team} is signed up
        </h3>
        <p className="text-white/75 text-[1rem] leading-relaxed mt-3 mb-5">
          Next, pay the <b className="text-white">${fee} entry fee</b> by{" "}
          <b className="text-white whitespace-nowrap">{deadline}</b>, by card or Zelle, with no fee.
        </p>
        <PayOptions cardUrl={done.payUrl} team={done.team} stacked />
        <p className="text-white/65 text-[0.88rem] mt-4">
          {done.emailed
            ? <>We&rsquo;ve emailed these payment details to {done.email}, so you can pay later too.</>
            : <>Keep this page open until you&rsquo;ve paid, or use &ldquo;Pay the entry fee&rdquo; further down.</>}
        </p>
        <button
          type="button"
          onClick={() => { setDone(null); setError(""); setBad(null); }}
          className="mt-4 text-mono text-[0.62rem] text-white/65 hover:text-[var(--ember-ink)] underline"
        >
          Register another team
        </button>
      </div>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBad(null);
    const fd = new FormData(e.currentTarget);
    const payload = {
      team: String(fd.get("team") || "").trim(),
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      company: String(fd.get("company") || ""),
    };
    const missing = (["team", "name", "email", "phone"] as Field[]).find((k) => !payload[k]);
    if (missing) {
      setBad(missing);
      setError(`Please enter ${FIELD_LABEL[missing]}.`);
      return;
    }
    setState("sending");
    try {
      let res: Response;
      try {
        res = await fetch("/api/eptcl/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        // The request never got an answer (offline, or the connection dropped): it may or may
        // not have arrived, so say so rather than "Failed to fetch".
        throw new Error(`We couldn't reach the server. Please call or text ${phone} before trying again.`);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.field) setBad(data.field as Field);
        throw new Error(data?.error || `Could not register that. Please call or text ${phone}.`);
      }
      setDone({ team: payload.team.replace(/\s+/g, " "), email: payload.email, payUrl: data.payUrl, emailed: !!data.emailed });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setState("idle");
    }
  }

  const field = (f: Field) => ({
    className: `${INPUT} ${bad === f ? INPUT_BAD : ""}`,
    "aria-invalid": bad === f,
    "aria-describedby": bad === f && error ? ERROR_ID : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-5 sm:p-7">
      {/* Honeypot: hidden from people, filled by bots. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div>
        <label htmlFor="eptcl-team" className={LABEL}>Team name</label>
        <input id="eptcl-team" name="team" required maxLength={60} autoComplete="organization" placeholder="e.g. Exton Strikers" {...field("team")} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div>
          <label htmlFor="eptcl-name" className={LABEL}>Primary contact name</label>
          <input id="eptcl-name" name="name" required maxLength={80} autoComplete="name" {...field("name")} />
        </div>
        <div>
          <label htmlFor="eptcl-phone" className={LABEL}>Phone (US)</label>
          <input id="eptcl-phone" name="phone" type="tel" required autoComplete="tel" placeholder="(484) 555-0123" {...field("phone")} />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="eptcl-email" className={LABEL}>Email</label>
        <input id="eptcl-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" {...field("email")} />
      </div>

      <p className="text-white/60 text-[0.78rem] leading-relaxed mt-5">
        By registering you agree that {LEGAL_NAME} may contact you by phone or email about the
        league. See our{" "}
        <a href="/privacy" className="underline hover:text-[var(--ember-ink)]">Privacy Policy</a>.
      </p>

      {error && (
        <p id={ERROR_ID} role="alert" className="mt-4 border border-red-500/40 bg-red-500/10 text-red-200 text-[0.9rem] px-3.5 py-2.5">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-5 w-full sm:w-auto inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] disabled:opacity-50 text-mono text-[0.8rem] transition-colors"
      >
        <span className="inline-block px-6 py-3.5">{state === "sending" ? "Registering…" : "Register team"}</span>
      </button>
    </form>
  );
}
