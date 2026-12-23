"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Pause, Play, RotateCcw, Send } from "lucide-react";
import { Logo, ProgressBar, EmptyState, LoadingState } from "@/components/shared/primitives";
import { ConfirmationDialog } from "@/components/shared/ConfirmationDialog";
import { SessionTimer } from "@/components/shared/SessionTimer";
import { CURRENT_MISSION as M, getVariant, LANGUAGES, sourceFile } from "@/data/demo-missions";
import { DEMO_SESSION_ID } from "@/data/demo-participant";
import { useQuest } from "@/hooks/use-quest";
import { cn } from "@/utils/cn";
import { getObjectiveStatuses, requiredProgress } from "@/utils/progress";
import { AIAssistantPanel } from "./AIAssistantPanel";
import { LanguageSelector } from "./LanguageSelector";
import { FileExplorer } from "./FileExplorer";
import { MissionInfoPanel } from "./MissionInfoPanel";
import { TestResultsPanel } from "./TestResultsPanel";

const CodeEditorPanel = dynamic(() => import("./CodeEditorPanel"), { ssr: false, loading: () => <LoadingState label="Loading editor" /> });

type Tab = "mission" | "code" | "ai" | "tests";
const TABS: { id: Tab; label: string }[] = [
  { id: "mission", label: "Mission" },
  { id: "code", label: "Code" },
  { id: "ai", label: "AI" },
  { id: "tests", label: "Tests" },
];

export function ArenaWorkspace() {
  const router = useRouter();
  const { hydrated, participant, session, startSession, openFile, setLanguage, editCode, togglePause, submit, testsRunning } = useQuest();
  const [tab, setTab] = useState<Tab>("code");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!hydrated) return <LoadingState label="Preparing arena" />;
  if (!participant.consent.research) {
    return <div className="grid min-h-screen place-items-center p-4"><EmptyState title="Consent required" body="Please complete onboarding before entering the Coding Arena." href="/onboarding" cta="Go to onboarding" /></div>;
  }
  if (!session) {
    return (
      <div className="grid min-h-screen place-items-center p-4">
        <div className="panel max-w-md p-8 text-center">
          <h1 className="text-lg font-semibold">Ready to start {M.codename}?</h1>
          <p className="mt-2 text-sm text-fg-muted">Your timer starts when you begin and can be paused at any time.</p>
          <button type="button" className="btn-primary mt-6" onClick={() => void startSession()}>Begin mission</button>
        </div>
      </div>
    );
  }
  if (session.status === "submitted") {
    return <div className="grid min-h-screen place-items-center p-4"><EmptyState title="Mission submitted" body="This session is complete. Your results are ready." href={`/results/${DEMO_SESSION_ID}`} cta="View results" /></div>;
  }

  const variant = getVariant(session.language);
  const langLabel = LANGUAGES.find((l) => l.id === session.language)?.label ?? "";
  const starter = sourceFile(session.language);
  const file = variant.files.find((f) => f.path === session.activeFile) ?? starter;
  const paused = session.status === "paused";
  const { pct } = requiredProgress(session);
  const stage = getObjectiveStatuses(session).filter((o) => !o.optional);
  const currentIdx = stage.findIndex((o) => !o.done);
  const stageLabel = currentIdx === -1 ? "Ready to submit" : `Stage ${currentIdx + 1}/${stage.length}: ${stage[currentIdx].label}`;
  const lastRun = session.testRuns[session.testRuns.length - 1];
  const unverified = !lastRun || lastRun.language !== session.language || lastRun.codeSnapshot !== session.files[starter.path];

  const doSubmit = async () => {
    setSubmitting(true);
    if (await submit()) return router.push(`/results/${DEMO_SESSION_ID}`);
    setSubmitting(false);
    setConfirmSubmit(false);
  };

  const show = (t: Tab) => cn(tab === t ? "flex" : "hidden", "lg:flex");

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-ink-900/90 px-3 py-2 backdrop-blur">
        <Link href="/quest" aria-label="Back to quest dashboard"><Logo compact /></Link>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{M.codename}: {M.title}</p>
          <p className="truncate text-[11px] text-fg-muted">{stageLabel}</p>
        </div>
        <div className="hidden w-40 md:block"><ProgressBar value={pct} label="Mission progress" /></div>
        <span className="hidden text-xs tabular-nums text-fg-muted md:inline">{pct}%</span>
        <div className="ml-auto flex items-center gap-2">
          <SessionTimer />
          <button type="button" className="btn-quiet" onClick={() => setConfirmLeave(true)}><LogOut className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Leave</span></button>
        </div>
      </header>

      <nav className="flex shrink-0 border-b border-line bg-ink-900 lg:hidden" aria-label="Arena panels">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id} className={cn("flex-1 py-2.5 text-sm", tab === t.id ? "border-b-2 border-brand text-fg" : "text-fg-muted")}>{t.label}</button>
        ))}
      </nav>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[290px_minmax(0,1fr)_360px]">
        <aside className={cn(show("mission"), "min-h-0 flex-col border-r border-line bg-ink-800/60")}><MissionInfoPanel /></aside>

        <main className={cn(tab === "code" || tab === "tests" ? "flex" : "hidden", "min-h-0 min-w-0 flex-col lg:flex")}>
          <div className={cn(show("code"), "relative min-h-0 flex-1 flex-col")}>
            <LanguageSelector value={session.language} onChange={setLanguage} disabled={paused} />
            <FileExplorer files={variant.files} active={file.path} onOpen={openFile} />
            <CodeEditorPanel file={file} value={session.files[file.path]} onChange={(v) => editCode(file.path, v)} disabled={paused} />
            {paused && (
              <div className="absolute inset-0 top-[83px] z-10 grid place-items-center bg-ink-950/80 backdrop-blur-sm">
                <div className="text-center">
                  <p className="font-semibold">Session paused</p>
                  <p className="mt-1 text-sm text-fg-muted">The timer is stopped. Resume whenever you are ready.</p>
                  <button type="button" className="btn-primary mt-4" onClick={togglePause}><Play className="h-4 w-4" aria-hidden /> Resume</button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-line bg-ink-900/70 px-3 py-2">
              <button type="button" className="btn-quiet" onClick={() => setConfirmReset(true)} disabled={paused || session.files[starter.path] === starter.content}><RotateCcw className="h-4 w-4" aria-hidden /> Reset code</button>
              <button type="button" className="btn-quiet lg:hidden" onClick={togglePause}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />} {paused ? "Resume" : "Pause"}</button>
              <button type="button" className="btn-primary ml-auto" onClick={() => setConfirmSubmit(true)} disabled={paused || testsRunning}><Send className="h-4 w-4" aria-hidden /> Submit Solution</button>
            </div>
          </div>
          <div className={cn(show("tests"))}><div className="w-full"><TestResultsPanel /></div></div>
        </main>

        <aside className={cn(show("ai"), "min-h-0 flex-col border-l border-line bg-ink-800/60")}><AIAssistantPanel /></aside>
      </div>

      <ConfirmationDialog open={confirmSubmit} title="Submit your solution?" confirmLabel="Submit solution" busy={submitting} onConfirm={() => void doSubmit()} onCancel={() => setConfirmSubmit(false)}>
        <p>You are submitting your <strong className="text-fg">{langLabel}</strong> solution. Submitting ends this mission, and you will see a summary of what happened.</p>
        {unverified && <p className="rounded-lg border border-warn/30 bg-warn/10 p-3 text-warn">{lastRun ? "Your current code has not been covered by a test run." : "You have not run the tests yet."} Verifying your final code is part of the task. You can still submit as is.</p>}
      </ConfirmationDialog>
      <ConfirmationDialog open={confirmReset} title="Reset to starter code?" confirmLabel="Reset code" cancelLabel="Cancel" onConfirm={() => { editCode(starter.path, starter.content); setConfirmReset(false); }} onCancel={() => setConfirmReset(false)}>
        <p>This replaces your edits in {starter.path} with the original starter code.</p>
      </ConfirmationDialog>
      <ConfirmationDialog open={confirmLeave} title="Leave the arena?" confirmLabel="Leave to dashboard" cancelLabel="Stay" onConfirm={() => router.push("/quest")} onCancel={() => setConfirmLeave(false)}>
        <p>Your progress is saved to your account. The timer stops when you leave.</p>
      </ConfirmationDialog>
    </div>
  );
}
