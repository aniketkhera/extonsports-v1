"use client";

import { useState } from "react";

/* The EPTCL 2027 sign-up form (app/eptcl/page.tsx). Posts same-origin to
   /api/eptcl/register, which files the sign-up in the Exton inbox and emails the contact
   their prefilled pay link; on success this shows that link as the next step.
   Client checks are guardrails only — the route re-validates every field. */

type Field = "team" | "name" | "email" | "phone";

const INPUT =
  "w-full bg-[var(--color-ink-2)] border border-[var(--color-line-2)] focus:border-[var(--color-ember)] text-white placeholder:text-white/30 px-3.5 py-3 text-[1rem] outline-none transition-colors";
const INPUT_BAD = "border-[var(--ember-ink)]";
const LABEL = "block text-mono text-[0.62rem] text-white/55 mb-1.5";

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

  if (!open) {
    return (
      <div className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-6" role="status">
        <p className="text-white text-[1.05rem]">Online registration has closed.</p>
        <p className="text-white/65 text-[0.95rem] mt-2">
          To ask about a place, call or text <a href={phoneHref} className="text-[var(--ember-ink)] underline">{phone}</a>.
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="border border-[var(--color-ember)] bg-[var(--color-ink)] p-6" role="status" aria-live="polite">
        <p className="text-mono text-[0.62rem] text-[var(--ember-ink)]">Registration received</p>
        <h3 className="text-cond text-white uppercase mt-2" style={{ fontSize: "clamp(1.6rem,4vw,2.2rem)", lineHeight: 1 }}>
          {done.team} is signed up
        </h3>
        <p className="text-white/75 text-[1rem] leading-relaxed mt-3">
          Next, pay the <b className="text-white">${fee} entry fee</b> by{" "}
          <b className="text-white">{deadline}</b>, by Zelle or card, with no fee.
        </p>
        <a
          href={done.payUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-block bg-[var(--color-ember)] text-black hover:bg-[var(--color-ember-hi)] text-mono text-[0.8rem] transition-colors"
        >
          <span className="inline-block px-6 py-3.5">Pay ${fee} now</span>
        </a>
        <p className="text-white/55 text-[0.88rem] mt-4">
          {done.emailed
            ? <>We&rsquo;ve emailed this link to {done.email}, so you can pay later too.</>
            : <>Keep this page open until you&rsquo;ve paid, or use the &ldquo;Pay the entry fee&rdquo; link further down.</>}
        </p>
        <button
          type="button"
          onClick={() => { setDone(null); setError(""); setBad(null); }}
          className="mt-4 text-mono text-[0.62rem] text-white/50 hover:text-white underline"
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
      setError("Please fill in every field.");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/eptcl/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.field) setBad(data.field as Field);
        throw new Error(data?.error || "Could not register that. Please try again.");
      }
      setDone({ team: payload.team.replace(/\s+/g, " "), email: payload.email, payUrl: data.payUrl, emailed: !!data.emailed });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setState("idle");
    }
  }

  const cls = (f: Field) => `${INPUT} ${bad === f ? INPUT_BAD : ""}`;

  return (
    <form onSubmit={submit} noValidate className="border border-[var(--color-line-2)] bg-[var(--color-ink)] p-5 sm:p-7">
      {/* Honeypot: hidden from people, filled by bots. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div>
        <label htmlFor="eptcl-team" className={LABEL}>Team name</label>
        <input id="eptcl-team" name="team" required maxLength={60} autoComplete="organization" placeholder="e.g. Exton Strikers" className={cls("team")} aria-invalid={bad === "team"} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div>
          <label htmlFor="eptcl-name" className={LABEL}>Primary contact name</label>
          <input id="eptcl-name" name="name" required maxLength={80} autoComplete="name" className={cls("name")} aria-invalid={bad === "name"} />
        </div>
        <div>
          <label htmlFor="eptcl-phone" className={LABEL}>Phone</label>
          <input id="eptcl-phone" name="phone" type="tel" required autoComplete="tel" placeholder="(484) 555-0123" className={cls("phone")} aria-invalid={bad === "phone"} />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="eptcl-email" className={LABEL}>Email</label>
        <input id="eptcl-email" name="email" type="email" required autoComplete="email" className={cls("email")} aria-invalid={bad === "email"} />
      </div>

      <p className="text-white/45 text-[0.75rem] leading-relaxed mt-5">
        By registering you agree that SQUASH TIGERS EXTON LLC may contact you by phone, text or
        email about the league. Msg &amp; data rates may apply. See our{" "}
        <a href="/sms" className="underline hover:text-white/70">SMS Terms</a> and{" "}
        <a href="/privacy" className="underline hover:text-white/70">Privacy Policy</a>.
      </p>

      {error && <p className="text-[var(--ember-ink)] text-[0.9rem] mt-4" role="alert">{error}</p>}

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
