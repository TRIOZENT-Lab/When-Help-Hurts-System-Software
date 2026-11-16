import { Award, Bug, CheckCircle2, FlaskConical, Lock, Repeat2, Rocket, type LucideIcon } from "lucide-react";
import type { AchievementStatus } from "@/types/achievement";
import { cn } from "@/utils/cn";

const ICONS: Record<string, LucideIcon> = {
  "first-mission": Rocket,
  "test-explorer": FlaskConical,
  "edge-case-explorer": Award,
  "debugging-journey": Bug,
  "mission-completed": CheckCircle2,
  "consistent-contributor": Repeat2,
};

export function AchievementBadge({ achievement }: { achievement: AchievementStatus }) {
  const Icon = achievement.earned ? ICONS[achievement.id] ?? Award : Lock;
  return (
    <div className="flex flex-col items-center gap-2 text-center" title={`${achievement.title}: ${achievement.earned ? "Earned" : "Locked"}`}>
      <span className={cn("grid h-14 w-14 place-items-center rounded-2xl border transition", achievement.earned ? "border-brand/40 bg-gradient-to-br from-brand/25 to-brand-violet/25 text-brand" : "border-line bg-ink-700/50 text-fg-faint")}>
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <span className={cn("text-[11px] font-medium leading-tight", achievement.earned ? "text-fg" : "text-fg-faint")}>{achievement.title}</span>
      <span className="sr-only">{achievement.earned ? "Earned" : "Locked"}</span>
    </div>
  );
}
