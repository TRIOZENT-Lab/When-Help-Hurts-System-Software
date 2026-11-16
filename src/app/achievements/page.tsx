"use client";

import Link from "next/link";
import { AchievementCard } from "@/components/achievements/AchievementCard";
import { MainLayout } from "@/components/layout/MainLayout";
import { DemoBadge, EmptyState, LoadingState, ProgressBar } from "@/components/shared/primitives";
import { DEMO_HISTORY, MILESTONES } from "@/data/demo-achievements";
import { useQuest } from "@/hooks/use-quest";
import { computeAchievements, computeXp, levelFor } from "@/utils/progress";
import { formatDuration } from "@/utils/format";

export default function AchievementsPage() {
  const { hydrated, participant, session } = useQuest();
  const list = computeAchievements(session);
  const xp = computeXp(list);
  const { level, prev, next } = levelFor(xp);
  const missions = session?.submission ? 1 : 0;
  const nextMs = MILESTONES.find((m) => m.xpAt > xp);
  const earned = list.filter((a) => a.earned);
  return (
    <MainLayout sidebar wide>
      {!hydrated ? <LoadingState /> : !participant.consent.research ? (
        <EmptyState title="Complete onboarding first" body="Achievements are tied to your quest session." href="/onboarding" cta="Go to onboarding" />
      ) : (
        <div className="space-y-6 animate-rise">
          <header>
            <p className="eyebrow">Achievement and progress center</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your milestones</h1>
            <p className="mt-2 max-w-2xl text-sm text-fg-muted">Badges recognise participation and verification activity. Points are gamification only and are not a measure of coding ability.</p>
          </header>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="panel-flat p-5"><p className="eyebrow">Missions completed</p><p className="mt-2 text-3xl font-semibold tabular-nums">{missions}</p></div>
            <div className="panel-flat p-5"><p className="eyebrow">Progress level</p><p className="mt-2 text-3xl font-semibold tabular-nums">Level {level}</p></div>
            <div className="panel-flat p-5"><p className="eyebrow">Gamification points</p><p className="mt-2 text-3xl font-semibold tabular-nums">{xp}</p></div>
          </div>
          <section className="panel p-6">
            <div className="mb-2 flex justify-between text-sm"><span className="font-medium">{nextMs ? `Next milestone: ${nextMs.label}` : "All milestones reached"}</span><span className="tabular-nums text-fg-muted">{xp} / {nextMs ? nextMs.xpAt : xp} pts</span></div>
            <ProgressBar value={nextMs ? (xp / nextMs.xpAt) * 100 : 100} label="Progress toward next milestone" />
            <p className="mt-2 text-xs text-fg-faint">Level {level} spans {prev}–{next} points.</p>
          </section>
          <section aria-labelledby="badge-h"><h2 id="badge-h" className="mb-3 font-semibold">Badges ({earned.length}/{list.length})</h2>
            <div className="grid gap-4 md:grid-cols-2">{list.map((a) => <AchievementCard key={a.id} achievement={a} />)}</div>
          </section>
          <section className="panel p-6">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Recent activity and mission history</h2><DemoBadge>Includes demo entries</DemoBadge></div>
            <ul className="divide-y divide-line text-sm">
              {session?.submission && <li className="flex justify-between py-2.5"><span>Mission 01: The Bug Hunter submitted</span><span className="text-fg-muted">{formatDuration(session.submission.elapsedSec)}</span></li>}
              {earned.map((a) => <li key={a.id} className="flex justify-between py-2.5"><span>Badge earned: {a.title}</span><span className="text-fg-muted">+{a.xp} pts</span></li>)}
              {DEMO_HISTORY.map((h) => <li key={h.id} className="flex justify-between py-2.5 text-fg-muted"><span>{h.title}</span><span className="text-xs">{h.detail}</span></li>)}
            </ul>
          </section>
          <div className="flex gap-3"><Link href="/leaderboard" className="btn-ghost">View leaderboard</Link><Link href="/quest" className="btn-ghost">Back to quest</Link></div>
        </div>
      )}
    </MainLayout>
  );
}
