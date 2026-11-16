"use client";

import { Check, Lock } from "lucide-react";
import { MILESTONES } from "@/data/demo-achievements";
import { UPCOMING_MISSIONS } from "@/data/demo-missions";
import { useQuest } from "@/hooks/use-quest";
import { computeAchievements, computeXp } from "@/utils/progress";
import { cn } from "@/utils/cn";

export function QuestTimeline() {
  const { session } = useQuest();
  const xp = computeXp(computeAchievements(session));
  return (
    <div className="space-y-6">
      <ol className="relative space-y-4 border-l border-line pl-6" aria-label="Progress milestones">
        {MILESTONES.map((m) => {
          const reached = xp >= m.xpAt;
          return (
            <li key={m.id} className="relative">
              <span className={cn("absolute -left-[31px] grid h-4 w-4 place-items-center rounded-full border", reached ? "border-ok bg-ok text-ink-950" : "border-line-strong bg-ink-800")} aria-hidden>
                {reached && <Check className="h-3 w-3" />}
              </span>
              <p className={cn("text-sm font-medium", !reached && "text-fg-muted")}>{m.label}</p>
              <p className="text-xs text-fg-faint">{reached ? "Reached" : "Not yet reached"}</p>
            </li>
          );
        })}
      </ol>
      <div>
        <p className="eyebrow mb-2">Upcoming missions (demonstration)</p>
        <ul className="space-y-2">
          {UPCOMING_MISSIONS.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3 text-sm text-fg-muted">
              <Lock className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{m.codename}: {m.title}</span>
              <span className="chip">Locked in prototype</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
