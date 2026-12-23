"use client";

import { LogOut, ShieldCheck, Shuffle } from "lucide-react";
import { useState } from "react";
import { ConfirmationDialog } from "@/components/shared/ConfirmationDialog";
import { useQuest } from "@/hooks/use-quest";
import { isResearcherContactConfigured, researcherContact } from "@/lib/study-config";

/** Pseudonym, consent status and withdrawal. Withdrawal calls the database function withdraw_consent(). */
export function ParticipationPanel() {
  const { mode, participant, consentBusy, error, shufflePseudonym, withdrawConsent } = useQuest();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const live = mode === "live";

  const onWithdraw = async () => {
    if (await withdrawConsent()) {
      setDone(true);
      setConfirm(false);
    }
  };

  if (done || participant.consent.withdrawn) {
    return (
      <section className="panel p-6" aria-labelledby="part-h">
        <h2 id="part-h" className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-warn" aria-hidden /> Consent withdrawn</h2>
        <p role="status" className="mt-2 text-sm text-fg-muted">
          Your consent has been withdrawn. You can no longer start sessions or use the AI assistant for the study, and you have been removed from the public leaderboard. Data already collected has not been deleted
          {isResearcherContactConfigured ? <>; contact {researcherContact.name} at <a className="text-brand hover:underline" href={`mailto:${researcherContact.email}`}>{researcherContact.email}</a> to ask for removal.</> : "; contact the researchers to ask for removal."}
        </p>
      </section>
    );
  }

  return (
    <section className="panel p-6" aria-labelledby="part-h">
      <h2 id="part-h" className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-ok" aria-hidden /> Your participation</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-fg-muted">Pseudonym{live ? " (saved)" : ""}</dt>
          <dd className="flex items-center gap-2 font-mono text-brand">{participant.displayName}<button type="button" className="btn-quiet !px-2 !py-1" onClick={() => void shufflePseudonym()} aria-label="Generate a new pseudonym"><Shuffle className="h-3.5 w-3.5" aria-hidden /></button></dd>
        </div>
        {live && participant.username && <div className="flex justify-between gap-3"><dt className="text-fg-muted">Account username (private)</dt><dd className="font-mono">{participant.username}</dd></div>}
        <div className="flex justify-between gap-3"><dt className="text-fg-muted">Research consent</dt><dd>{participant.consent.research ? `Granted${participant.consent.version ? ` (version ${participant.consent.version})` : ""}` : "Not granted"}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-fg-muted">Public leaderboard</dt><dd>{participant.consent.publicLeaderboard ? "Pseudonym shown" : "Not shown"}</dd></div>
      </dl>
      {error && <p role="alert" className="mt-3 text-xs text-bad">{error}</p>}
      <button type="button" className="btn-ghost mt-4" onClick={() => setConfirm(true)} disabled={!participant.consent.research}><LogOut className="h-4 w-4" aria-hidden /> Withdraw from the study</button>
      <ConfirmationDialog open={confirm} title="Withdraw from the study?" confirmLabel="Withdraw consent" cancelLabel="Keep participating" busy={consentBusy} onConfirm={() => void onWithdraw()} onCancel={() => setConfirm(false)}>
        <p>You will stop taking part: no new sessions, no AI assistant use, and no public leaderboard entry.</p>
        <p>Data already collected is not deleted automatically. You can ask the researchers to remove it.</p>
      </ConfirmationDialog>
    </section>
  );
}
