"use client";

import { Check, ChevronDown, ChevronUp, Play, X } from "lucide-react";
import { useState } from "react";
import { CURRENT_MISSION, LANGUAGES, sourceFile } from "@/data/demo-missions";
import { useQuest } from "@/hooks/use-quest";
import { cn } from "@/utils/cn";
import { ExecutionStatus, type ExecState } from "./ExecutionStatus";

export function TestResultsPanel() {
  const { session, testsRunning, runTests, error } = useQuest();
  const [open, setOpen] = useState(true);
  const run = session?.testRuns[session.testRuns.length - 1];
  const passed = run?.results.filter((r) => r.status === "passed").length ?? 0;
  const total = CURRENT_MISSION.tests.length;
  const state: ExecState = testsRunning ? "running" : !run ? "idle" : passed === total ? "passed" : "failed";
  const locked = !session || session.status !== "active";
  const runLang = LANGUAGES.find((l) => l.id === run?.language)?.label;
  const otherLang = !!run && !!session && run.language !== session.language;
  const stale = !!run && !!session && !otherLang && run.codeSnapshot !== session.files[sourceFile(session.language).path];

  return (
    <section aria-label="Test and execution console" className={cn("flex flex-col border-t border-line bg-ink-900/80", open ? "h-64" : "h-12")}>
      <div className="flex h-12 shrink-0 items-center gap-3 px-3">
        <button type="button" className="btn-quiet !px-2" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Collapse console" : "Expand console"}>
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
        <h2 className="text-sm font-semibold">Tests</h2>
        <ExecutionStatus state={state} />
        {run && <span className="hidden text-xs text-fg-muted sm:inline tabular-nums">{runLang} · {passed}/{total} passed · {run.durationMs} ms (simulated)</span>}
        <button type="button" onClick={() => { setOpen(true); void runTests(); }} disabled={locked || testsRunning} className="btn-ghost ml-auto !py-1.5">
          <Play className="h-3.5 w-3.5" aria-hidden /> Run Tests
        </button>
      </div>
      {open && (
        <div className="grid min-h-0 flex-1 gap-3 overflow-hidden px-3 pb-3 md:grid-cols-[1fr_1fr]">
          <div className="min-h-0 overflow-y-auto rounded-xl border border-line bg-ink-950 p-3">
            {!run && !testsRunning && <p className="text-sm text-fg-faint">Run the tests to see results. Results come from a simulated demo checker; your code is not executed.</p>}
            {testsRunning && <p className="text-sm text-fg-muted" role="status">Running simulated tests…</p>}
            {run && !testsRunning && (
              <ul className="space-y-1.5">
                {CURRENT_MISSION.tests.map((t) => {
                  const r = run.results.find((x) => x.testId === t.id);
                  const ok = r?.status === "passed";
                  return (
                    <li key={t.id} className="flex items-start gap-2 text-[13px]">
                      {ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-label="Passed" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-bad" aria-label="Failed" />}
                      <span><span className="font-medium">{t.name}</span> <span className="chip !py-0 text-[10px]">{t.category}</span>
                        {!ok && r?.message && <span className="block font-mono text-xs text-bad/90">{r.message}</span>}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="min-h-0 overflow-y-auto rounded-xl border border-line bg-ink-950 p-3 font-mono text-xs leading-relaxed text-fg-muted">
            <p className="text-fg-faint">$ simulated-runner {run ? `(${runLang})` : ""}</p>
            {error && <p className="text-bad">{error}</p>}
            {run ? (
              <>
                <p>{passed} passed, {total - passed} failed, {total} total</p>
                {run.note && <p className="text-warn">{run.note}</p>}
                {otherLang && <p className="text-warn">This run used {runLang}. Run the tests again for your current language.</p>}
                {stale && <p className="text-warn">Code changed since this run. Re-run to verify your latest edit.</p>}
                <p className="mt-2 text-fg-faint">Run #{session!.testRuns.length} · {runLang} · demonstration checker, not real execution or compilation</p>
              </>
            ) : <p>Waiting for first run…</p>}
          </div>
        </div>
      )}
    </section>
  );
}
