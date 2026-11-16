"use client";

import { Check, Circle } from "lucide-react";
import { useQuest } from "@/hooks/use-quest";
import { getObjectiveStatuses, requiredProgress } from "@/utils/progress";
import { ProgressBar } from "@/components/shared/primitives";
import { cn } from "@/utils/cn";

export function MissionProgress({ showChecklist = true }: { showChecklist?: boolean }) {
  const { session } = useQuest();
  const { done, total, pct } = requiredProgress(session);
  const objectives = getObjectiveStatuses(session);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between text-sm">
        <span className="font-medium">Mission progress</span>
        <span className="tabular-nums text-fg-muted">{done}/{total} required stages</span>
      </div>
      <ProgressBar value={pct} label="Mission progress" />
      {showChecklist && (
        <ul className="mt-4 space-y-2">
          {objectives.map((o) => (
            <li key={o.id} className="flex items-start gap-2.5 text-sm">
              {o.done ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-label="Completed" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-fg-faint" aria-label="Not completed" />}
              <span className={cn(o.done ? "text-fg" : "text-fg-muted")}>
                {o.label}
                {o.optional && <span className="ml-2 chip !py-0 text-[10px]">optional</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
