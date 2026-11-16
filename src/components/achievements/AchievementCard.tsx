import { Check, Lock } from "lucide-react";
import type { AchievementStatus } from "@/types/achievement";
import { cn } from "@/utils/cn";
import { AchievementBadge } from "./AchievementBadge";

export function AchievementCard({ achievement: a }: { achievement: AchievementStatus }) {
  return (
    <article className={cn("panel flex gap-4 p-5 transition", !a.earned && "opacity-80")}>
      <AchievementBadge achievement={a} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold">{a.title}</h3>
          <span className={cn("chip", a.earned ? "border-ok/30 text-ok" : "")}>{a.earned ? <><Check className="h-3 w-3" aria-hidden /> Earned</> : <><Lock className="h-3 w-3" aria-hidden /> Locked</>}</span>
        </div>
        <p className="mt-1 text-sm text-fg-muted">{a.description}</p>
        <p className="mt-2 text-xs text-fg-faint">How: {a.criteria} · {a.xp} points</p>
      </div>
    </article>
  );
}
