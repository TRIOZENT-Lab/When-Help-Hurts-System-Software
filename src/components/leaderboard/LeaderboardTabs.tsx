import type { LeaderboardCategory, LeaderboardCategoryId } from "@/types/leaderboard";
import { cn } from "@/utils/cn";

export function LeaderboardTabs({ categories, active, onChange }: { categories: LeaderboardCategory[]; active: LeaderboardCategoryId; onChange: (id: LeaderboardCategoryId) => void }) {
  return (
    <div role="tablist" aria-label="Leaderboard categories" className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-ink-800 p-1">
      {categories.map((c) => (
        <button key={c.id} type="button" role="tab" id={`tab-${c.id}`} aria-selected={active === c.id} aria-controls="lb-panel" onClick={() => onChange(c.id)}
          className={cn("shrink-0 rounded-lg px-3.5 py-2 text-sm transition", active === c.id ? "bg-ink-600 text-fg shadow-sm" : "text-fg-muted hover:text-fg")}>
          {c.title}
        </button>
      ))}
    </div>
  );
}
