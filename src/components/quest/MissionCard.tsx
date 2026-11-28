"use client";

import { ArrowRight, Clock, Code2, Target } from "lucide-react";
import Link from "next/link";
import { CURRENT_MISSION as M, LANGUAGES } from "@/data/demo-missions";
import { DEMO_SESSION_ID } from "@/data/demo-participant";
import { useQuest } from "@/hooks/use-quest";
import { MissionProgress } from "./MissionProgress";

export function MissionCard() {
  const { session, startSession } = useQuest();
  const started = !!session;
  const submitted = session?.status === "submitted";
  return (
    <article className="panel relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-violet/10 blur-3xl" aria-hidden />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip border-brand/30 bg-brand/10 text-brand">{M.codename}</span>
          <span className="chip">Difficulty: {M.difficulty}</span>
          <span className="chip"><Clock className="h-3 w-3" aria-hidden /> ~{M.estimatedMinutes} min</span>
          <span className="chip"><Code2 className="h-3 w-3" aria-hidden /> {LANGUAGES.map((l) => l.label).join(" · ")}</span>
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight">{M.title}</h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-fg-muted">{M.scenario}</p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="eyebrow mb-3 flex items-center gap-2"><Target className="h-3.5 w-3.5" aria-hidden /> Objectives</h3>
            <MissionProgress />
          </div>
          <div>
            <h3 className="eyebrow mb-3">Completion requirements</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm text-fg-muted marker:text-brand">
              {M.requirements.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="mt-4 rounded-lg border border-line bg-ink-900/60 p-3 text-xs leading-relaxed text-fg-muted">
              There is no rush and no penalty for taking your time. Using the AI assistant is optional and never required to finish.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {submitted ? (
            <Link href={`/results/${DEMO_SESSION_ID}`} className="btn-primary">View mission results <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          ) : (
            <Link href={`/arena/${DEMO_SESSION_ID}`} onClick={() => !started && void startSession()} className="btn-primary px-6 py-3">
              {started ? "Return to Coding Arena" : "Enter Coding Arena"} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
