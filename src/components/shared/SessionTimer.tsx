"use client";

import { Pause, Play, Timer } from "lucide-react";
import { useQuest } from "@/hooks/use-quest";
import { formatDuration } from "@/utils/format";

export function SessionTimer() {
  const { session, togglePause } = useQuest();
  if (!session) return null;
  const paused = session.status === "paused";
  const done = session.status === "submitted";
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-line bg-ink-700/60 py-1 pl-3 pr-1">
      <Timer className="h-3.5 w-3.5 text-fg-faint" aria-hidden />
      <span className="font-mono text-sm tabular-nums" aria-label={`Elapsed active time ${formatDuration(session.elapsedSec)}`}>{formatDuration(session.elapsedSec)}</span>
      {paused && <span className="chip border-warn/30 text-warn">Paused</span>}
      {!done && (
        <button type="button" onClick={togglePause} className="btn-quiet !px-2 !py-1.5" aria-label={paused ? "Resume timer" : "Pause timer"}>
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}
