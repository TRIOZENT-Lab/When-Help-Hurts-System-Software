"use client";

import { levelFor, computeAchievements, computeXp } from "@/utils/progress";
import { useQuest } from "@/hooks/use-quest";
import { ProgressBar } from "./primitives";

export function ParticipantProfile() {
  const { participant, session } = useQuest();
  const xp = computeXp(computeAchievements(session));
  const { level, prev, next } = levelFor(xp);
  const initials = participant.displayName.split("-").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="panel-flat p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-violet to-brand-cyan text-sm font-bold text-ink-950" aria-hidden>{initials}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{participant.displayName}</p>
          <p className="text-xs text-fg-muted">Pseudonymous · Level {level}</p>
        </div>
      </div>
      <div className="mt-3">
        <ProgressBar value={next === prev ? 100 : ((xp - prev) / (next - prev)) * 100} label="Progress to next level" />
        <p className="mt-1.5 text-[11px] text-fg-faint">{xp} gamification points (not a skill measure)</p>
      </div>
    </div>
  );
}
