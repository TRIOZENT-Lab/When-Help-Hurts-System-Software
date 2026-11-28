"use client";

import { CheckCircle2, CircleAlert, Clock, FlaskConical, MessagesSquare, Send, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { AchievementBadge } from "@/components/achievements/AchievementBadge";
import { MainLayout } from "@/components/layout/MainLayout";
import { EmptyState, LoadingState, ProgressBar } from "@/components/shared/primitives";
import { CURRENT_MISSION, LANGUAGES } from "@/data/demo-missions";
import { useQuest } from "@/hooks/use-quest";
import { formatDuration } from "@/utils/format";
import { computeAchievements, computeResults, computeXp } from "@/utils/progress";

export default function ResultsPage() {
  const { hydrated, session } = useQuest();
  if (!hydrated) return <MainLayout><LoadingState label="Loading results" /></MainLayout>;
  if (!session?.submission) {
    return <MainLayout><EmptyState title="No submission yet" body="Submit a solution in the Coding Arena to see your mission summary here." href="/quest" cta="Back to quest" /></MainLayout>;
  }
  const r = computeResults(session);
  const badges = computeAchievements(session);
  const earned = badges.filter((b) => b.earned);
  const allPassed = r.passed === r.total;
  const langLabel = LANGUAGES.find((l) => l.id === session.submission!.language)?.label;
  const stats = [
    { icon: FlaskConical, label: "Test runs", value: r.testRuns },
    { icon: MessagesSquare, label: "AI interactions", value: r.aiInteractions },
    { icon: Send, label: "Code submissions", value: r.submissions },
    { icon: Clock, label: "Active time", value: formatDuration(r.elapsedSec) },
  ];
  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl space-y-6 animate-rise">
        <header>
          <p className="eyebrow">Mission results</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Mission 01 submitted{langLabel ? ` · ${langLabel}` : ""}</h1>
          <p className="mt-2 text-sm text-fg-muted">Thank you for contributing. This summary describes what happened in this one session. It is not an assessment of your ability as a developer.</p>
        </header>

        <section className="panel p-6" aria-labelledby="obj-h">
          <h2 id="obj-h" className="font-semibold">Task results <span className="ml-2 chip">Objective</span></h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-2 text-sm">
                {allPassed ? <CheckCircle2 className="h-5 w-5 text-ok" aria-hidden /> : <CircleAlert className="h-5 w-5 text-warn" aria-hidden />}
                <span className="font-medium">Final test result: {r.passed}/{r.total} passing</span>
              </div>
              <div className="mt-3"><ProgressBar value={(r.passed / r.total) * 100} label="Final tests passing" tone={allPassed ? "ok" : "brand"} /></div>
              <p className="mt-2 text-xs text-fg-faint">From the last simulated run. Test results are not an absolute measure of coding ability.</p>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <ShieldCheck className={`mt-0.5 h-5 w-5 shrink-0 ${r.verifiedOnFinalCode ? "text-ok" : "text-warn"}`} aria-hidden />
              <div>
                <p className="font-medium">Verification: {r.verifiedOnFinalCode ? "final code was tested" : r.testRuns ? "submitted code was not covered by the last test run" : "tests were not run"}</p>
                <p className="mt-1 text-xs text-fg-muted">Status of the submitted code: {r.verifiedOnFinalCode ? "matches your most recent test run." : "not covered by a test run."}</p>
              </div>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="panel-flat p-4"><dt className="flex items-center gap-1.5 text-xs text-fg-muted"><Icon className="h-3.5 w-3.5" aria-hidden /> {label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd></div>
            ))}
          </dl>
          {r.passed < r.total && (
            <ul className="mt-4 space-y-1 text-sm text-fg-muted">
              {CURRENT_MISSION.tests.filter((t) => session.testRuns.at(-1)?.results.find((x) => x.testId === t.id)?.status === "failed").map((t) => <li key={t.id}>Still failing: {t.name}</li>)}
            </ul>
          )}
        </section>

        <section className="panel p-6" aria-labelledby="game-h">
          <h2 id="game-h" className="font-semibold">Progress and badges <span className="ml-2 chip border-brand-violet/40 text-brand-violet">Gamification</span></h2>
          <p className="mt-1 text-sm text-fg-muted">{earned.length} of {badges.length} badges earned · {computeXp(badges)} points. Points reflect participation, not performance.</p>
          <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-6">{badges.map((b) => <AchievementBadge key={b.id} achievement={b} />)}</div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/achievements" className="btn-primary">View achievements</Link>
          <Link href="/leaderboard" className="btn-ghost">View leaderboard</Link>
          <Link href="/quest" className="btn-quiet">Back to quest</Link>
        </div>
      </div>
    </MainLayout>
  );
}
