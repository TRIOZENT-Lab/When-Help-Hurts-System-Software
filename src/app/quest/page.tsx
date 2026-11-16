"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { AchievementBadge } from "@/components/achievements/AchievementBadge";
import { MissionCard } from "@/components/quest/MissionCard";
import { QuestTimeline } from "@/components/quest/QuestTimeline";
import { EmptyState, LoadingState, ProgressBar } from "@/components/shared/primitives";
import { useQuest } from "@/hooks/use-quest";
import { computeAchievements, requiredProgress } from "@/utils/progress";

export default function QuestPage() {
  const { hydrated, participant, session } = useQuest();
  const badges = computeAchievements(session);
  const { pct } = requiredProgress(session);
  return (
    <MainLayout sidebar wide>
      {!hydrated ? (
        <LoadingState label="Loading quest" />
      ) : !participant.consent.research ? (
        <EmptyState title="Complete onboarding first" body="Please review the study information and give research consent before starting the quest." href="/onboarding" cta="Go to onboarding" />
      ) : (
        <div className="space-y-6 animate-rise">
          <header>
            <p className="eyebrow">Quest dashboard</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Welcome, <span className="font-mono text-brand">{participant.displayName}</span></h1>
            <p className="mt-2 text-fg-muted">Take your time. Your mission is ready whenever you are.</p>
            <div className="mt-5 max-w-md"><div className="mb-1.5 flex justify-between text-xs text-fg-muted"><span>Overall quest progress</span><span className="tabular-nums">{pct}%</span></div><ProgressBar value={pct} label="Overall quest progress" /></div>
          </header>
          <MissionCard />
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="panel p-6" aria-labelledby="badges-h">
              <h2 id="badges-h" className="font-semibold">Achievement badges</h2>
              <p className="mt-1 text-xs text-fg-muted">Earned through participation events, never for speed.</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {badges.map((b) => <AchievementBadge key={b.id} achievement={b} />)}
              </div>
            </section>
            <section className="panel p-6" aria-labelledby="ms-h">
              <h2 id="ms-h" className="mb-4 font-semibold">Progress milestones</h2>
              <QuestTimeline />
            </section>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
