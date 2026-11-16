import { FileCode2, FileText, Lock } from "lucide-react";
import type { MissionFile } from "@/types/mission";
import { cn } from "@/utils/cn";

export function FileExplorer({ files, active, onOpen }: { files: MissionFile[]; active: string; onOpen: (path: string) => void }) {
  return (
    <div role="tablist" aria-label="Open files" className="flex gap-1 overflow-x-auto border-b border-line bg-ink-900/70 px-2 pt-2">
      {files.map((f) => {
        const Icon = f.language === "markdown" ? FileText : FileCode2;
        const selected = f.path === active;
        return (
          <button key={f.path} type="button" role="tab" aria-selected={selected} title={f.description} onClick={() => onOpen(f.path)}
            className={cn("flex shrink-0 items-center gap-2 rounded-t-lg border border-b-0 px-3 py-2 text-xs transition", selected ? "border-line bg-ink-950 text-fg" : "border-transparent text-fg-muted hover:text-fg")}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span className="font-mono">{f.path.split("/").pop()}</span>
            {f.readOnly && <Lock className="h-3 w-3 text-fg-faint" aria-label="read-only" />}
          </button>
        );
      })}
    </div>
  );
}
