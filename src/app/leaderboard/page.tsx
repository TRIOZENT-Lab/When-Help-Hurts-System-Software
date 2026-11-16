"use client";

import { Info } from "lucide-react";
import { useMemo, useState } from "react";
import { LeaderboardPodium } from "@/components/leaderboard/LeaderboardPodium";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { LeaderboardTabs } from "@/components/leaderboard/LeaderboardTabs";
import { MainLayout } from "@/components/layout/MainLayout";
import { DemoBadge, LoadingState } from "@/components/shared/primitives";
import { useQuest } from "@/hooks/use-quest";
import { leaderboardService } from "@/services";
import type { LeaderboardCategoryId } from "@/types/leaderboard";

export default function LeaderboardPage() {
  const { hydrated, participant, session, setPublicLeaderboard } = useQuest();
  const [active, setActive] = useState<LeaderboardCategoryId>("accuracy");
  const opted = participant.consent.publicLeaderboard;
  const boards = useMemo(() => leaderboardService.getBoards(session, opted, participant.displayName), [session, opted, participant.displayName]);
  const scope = leaderboardService.getScope();
  const board = boards.find((b) => b.category.id === active)!;
  const { category, entries, self } = board;

  return (
    <MainLayout sidebar wide>
      {!hydrated ? <LoadingState /> : (
        <div className="space-y-6 animate-rise">
          <header>
            <p className="eyebrow">Leaderboard</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Separate rankings, no single overall score</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <DemoBadge>Demonstration leaderboard</DemoBadge>
              <span className="chip">Scope: {scope.missionTitle} · {scope.version} · {scope.condition}</span>
            </div>
            <p className="mt-3 text-sm text-fg-muted">Demonstration leaderboard — rankings use synthetic sample data.</p>
          </header>

          <section className="panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="priv-h">
            <div>
              <h2 id="priv-h" className="text-sm font-semibold">Public pseudonymous ranking</h2>
              <p className="mt-1 text-xs text-fg-muted">{opted ? `Your pseudonym (${participant.displayName}) may appear on the board once you have a submission.` : "You are not shown publicly. You can still see where you would rank, privately."}</p>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={opted} onChange={(e) => setPublicLeaderboard(e.target.checked)} className="h-4 w-4 accent-[#8b6bff]" />
              Show my pseudonym publicly
            </label>
          </section>

          <LeaderboardTabs categories={boards.map((b) => b.category)} active={active} onChange={setActive} />

          <section id="lb-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="panel space-y-6 p-6">
            <div>
              <h2 className="text-xl font-semibold">{category.title}</h2>
              <p className="mt-1 text-sm text-fg-muted">{category.short}</p>
              <p className="mt-2 flex items-start gap-2 rounded-lg border border-line bg-ink-900/60 p-3 text-xs leading-relaxed text-fg-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {category.logic}</p>
            </div>
            <LeaderboardPodium entries={entries.slice(0, 3)} unit={category.unit} />
            <LeaderboardTable entries={entries.slice(0, 10)} unit={category.unit} />
            <div className="rounded-xl border border-line bg-ink-900/60 p-4 text-sm">
              <p className="eyebrow mb-1">Your position</p>
              {!self ? <p className="text-fg-muted">Submit a mission to see where you stand in this category.</p>
                : !self.eligible ? <p className="text-warn">{self.reason}</p>
                : <p>{self.isPublic ? "Public rank" : "Private rank"} <span className="font-semibold">#{self.rank}</span> of {entries.length + (self.isPublic ? 0 : 1)} · score <span className="font-mono">{self.score}{category.unit === "%" ? "%" : ` ${category.unit}`}</span></p>}
              <p className="mt-2 text-xs text-fg-faint">Failed intermediate test runs are not counted as final mistakes. Rankings do not combine different tasks or conditions. Do not skip verification to climb a ranking.</p>
            </div>
          </section>
        </div>
      )}
    </MainLayout>
  );
}
