"use client";

import { ShieldCheck, Trophy } from "lucide-react";
import { useState } from "react";

interface Props {
  onAccept: (research: boolean, publicLeaderboard: boolean) => void;
  onDecline: () => void;
}

export function ConsentPanel({ onAccept, onDecline }: Props) {
  const [research, setResearch] = useState(false);
  const [publicLb, setPublicLb] = useState(false);
  return (
    <div className="panel space-y-5 p-6">
      <fieldset className="rounded-xl border border-line bg-ink-900/60 p-4">
        <legend className="flex items-center gap-2 px-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-brand" aria-hidden /> Research consent (required to participate)</legend>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-fg-muted">
          <input type="checkbox" checked={research} onChange={(e) => setResearch(e.target.checked)} className="mt-1 h-4 w-4 accent-[#5b8cff]" />
          <span>I have read the study information above. I understand participation is voluntary, I may withdraw at any time, and I agree to take part in the research activity.</span>
        </label>
      </fieldset>
      <fieldset className="rounded-xl border border-line bg-ink-900/60 p-4">
        <legend className="flex items-center gap-2 px-2 text-sm font-semibold"><Trophy className="h-4 w-4 text-brand-violet" aria-hidden /> Public leaderboard (optional, separate)</legend>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-fg-muted">
          <input type="checkbox" checked={publicLb} onChange={(e) => setPublicLb(e.target.checked)} className="mt-1 h-4 w-4 accent-[#8b6bff]" />
          <span>Optionally show my <strong className="text-fg">pseudonymous display name</strong> and category scores on the public leaderboard. Declining has no effect on my participation.</span>
        </label>
      </fieldset>
      <p className="text-xs text-fg-faint">Prototype notice: your choices are held in this browser tab only. Nothing is stored or sent anywhere as a consent record.</p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onDecline}>Decline and exit</button>
        <button type="button" className="btn-primary" disabled={!research} onClick={() => onAccept(research, publicLb)} aria-describedby={!research ? "consent-hint" : undefined}>
          Continue to quest
        </button>
      </div>
      {!research && <p id="consent-hint" className="text-right text-xs text-fg-faint">Continue is enabled after you tick the research consent box.</p>}
    </div>
  );
}
