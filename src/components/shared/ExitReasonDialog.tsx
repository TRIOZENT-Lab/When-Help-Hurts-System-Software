"use client";

const REASONS = [
  ["tired", "Feeling tired"],
  ["other_work", "Had other work"],
  ["outage", "Outage / disconnectivity issue"],
  ["server_issue", "Issues from our own server"],
];

export function ExitReasonDialog({ onAnswer }: { onAnswer: (reason: string | null) => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/70 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="exit-h" className="panel w-full max-w-md p-6">
        <h2 id="exit-h" className="text-lg font-semibold">Welcome back</h2>
        <p className="mt-2 text-sm text-fg-muted">Why did you leave the task last time?</p>
        <div className="mt-4 grid gap-2">
          {REASONS.map(([id, label]) => <button key={id} type="button" className="btn-ghost" onClick={() => onAnswer(id)}>{label}</button>)}
          <button type="button" className="btn-quiet" onClick={() => onAnswer(null)}>Skip</button>
        </div>
      </div>
    </div>
  );
}
