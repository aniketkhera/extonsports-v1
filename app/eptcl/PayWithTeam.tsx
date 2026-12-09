"use client";

import { useRef, useState } from "react";
import PayOptions from "./PayOptions";
import { TEAM_MAX, cleanTeamName, eptclPayUrl } from "@/lib/eptcl";

/* The page's "Pay the entry fee" section, with the team name REQUIRED first (Aniket,
   2026-12-09, looking at the pay page that the general link opened with "EPTCL 2027 ·" and
   no team: "also add a mandatory field for team name").

   The card link is only live once the name passes the sign-up's own rules (lib/eptcl.ts
   cleanTeamName); it then opens the pay page with "EPTCL 2027 · <team>" in "What it's for".
   Until then the button is dimmed, and pressing it says what is missing and puts the cursor
   in the field. The Zelle memo line names the team as it is typed.

   This governs the path from /eptcl. The pay page itself (orangish-app /pay/exton-sports)
   is shared by every kind of Exton payment and keeps "What it's for" optional. */

const INPUT =
  "w-full bg-[var(--color-ink-2)] border border-[var(--color-line-2)] focus:border-[var(--color-ember)] text-white placeholder:text-[var(--color-muted)] px-3.5 py-3 text-[1rem] outline-none transition-colors";

export default function PayWithTeam() {
  const [raw, setRaw] = useState("");
  const [tried, setTried] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const team = cleanTeamName(raw);
  const error =
    tried && !team
      ? raw.trim()
        ? `Enter a team name of 2 to ${TEAM_MAX} characters, with letters and no links or numbers.`
        : "Enter your team name first."
      : "";

  return (
    <div>
      <div className="max-w-[520px]">
        <label htmlFor="pay-team" className="block text-mono text-[0.62rem] text-white/60 mb-1.5">
          Team name <span className="text-[var(--ember-ink)]">(required)</span>
        </label>
        <input
          ref={input}
          id="pay-team"
          name="team"
          required
          aria-required="true"
          maxLength={TEAM_MAX}
          autoComplete="organization"
          placeholder="The team you registered"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onBlur={() => raw.trim() && setTried(true)}
          aria-invalid={!!error}
          aria-describedby={error ? "pay-team-error" : undefined}
          className={`${INPUT} ${error ? "!border-red-500" : ""}`}
        />
        {error && (
          <p id="pay-team-error" role="alert" className="mt-3 border border-red-500/40 bg-red-500/10 text-red-200 text-[0.9rem] px-3.5 py-2.5">
            {error}
          </p>
        )}
      </div>
      <div className="mt-5">
        <PayOptions
          cardUrl={team ? eptclPayUrl({ team }) : "#pay-team"}
          team={team ?? undefined}
          cardBlocked={!team}
          onCardClick={(e) => {
            if (team) return;
            e.preventDefault();
            setTried(true);
            input.current?.focus();
          }}
        />
      </div>
    </div>
  );
}
