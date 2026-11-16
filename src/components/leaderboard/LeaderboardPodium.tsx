import { Crown } from "lucide-react";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { cn } from "@/utils/cn";

const HEIGHT = { 1: "h-36", 2: "h-28", 3: "h-24" } as const;

export function LeaderboardPodium({ entries, unit }: { entries: LeaderboardEntry[]; unit: string }) {
  const order = [entries[1], entries[0], entries[2]].filter(Boolean);
  return (
    <ol className="grid grid-cols-3 items-end gap-3" aria-label="Top three">
      {order.map((e) => (
        <li key={e.rank} className="flex flex-col items-center text-center">
          {e.rank === 1 && <Crown className="mb-1 h-5 w-5 text-warn" aria-label="First place" />}
          <p className={cn("max-w-full truncate text-sm font-medium", e.isSelf && "text-brand")}>{e.displayName}{e.isSelf && " (you)"}</p>
          <p className="font-mono text-xs text-fg-muted tabular-nums">{e.score}{unit === "%" ? "%" : ` ${unit}`}</p>
          <div className={cn("mt-2 grid w-full place-items-center rounded-t-xl border border-b-0 border-line bg-gradient-to-b text-2xl font-semibold", HEIGHT[e.rank as 1 | 2 | 3], e.rank === 1 ? "from-brand/30 to-ink-800" : e.rank === 2 ? "from-brand-violet/25 to-ink-800" : "from-brand-cyan/20 to-ink-800")}>
            <span aria-label={`Rank ${e.rank}`}>#{e.rank}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
