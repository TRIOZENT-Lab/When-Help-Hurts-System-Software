import type { LeaderboardEntry } from "@/types/leaderboard";
import { cn } from "@/utils/cn";

export function LeaderboardTable({ entries, unit }: { entries: LeaderboardEntry[]; unit: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Rankings (synthetic demonstration data)</caption>
        <thead className="bg-ink-700/60 text-xs uppercase tracking-wider text-fg-faint">
          <tr><th scope="col" className="px-4 py-2.5">Rank</th><th scope="col" className="px-4 py-2.5">Participant</th><th scope="col" className="px-4 py-2.5 text-right">Score ({unit})</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {entries.map((e) => (
            <tr key={`${e.rank}-${e.displayName}`} className={cn(e.isSelf && "bg-brand/10")}>
              <td className="px-4 py-2.5 font-mono tabular-nums">#{e.rank}</td>
              <td className="px-4 py-2.5">{e.displayName}{e.isSelf && <span className="ml-2 chip border-brand/40 text-brand">You</span>}</td>
              <td className="px-4 py-2.5 text-right font-mono tabular-nums">{e.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
