"use client";

import { BookOpenCheck, FileCode2 } from "lucide-react";
import { CURRENT_MISSION as M, DEFAULT_LANGUAGE, getVariant } from "@/data/demo-missions";
import { MissionProgress } from "@/components/quest/MissionProgress";
import { useQuest } from "@/hooks/use-quest";

export function MissionInfoPanel() {
  const { session, markBriefRead, openFile } = useQuest();
  return (
    <section aria-label="Mission information" className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
      <div>
        <p className="eyebrow">{M.codename}</p>
        <h2 className="mt-1 text-base font-semibold">{M.title}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">{M.scenario}</p>
        <button type="button" onClick={markBriefRead} disabled={!session || session.briefRead} className="btn-ghost mt-3 w-full !py-2 text-xs">
          <BookOpenCheck className="h-4 w-4" aria-hidden /> {session?.briefRead ? "Brief marked as read" : "I have read the brief"}
        </button>
      </div>
      <div>
        <h3 className="eyebrow mb-2">Requirements</h3>
        <ul className="list-disc space-y-1.5 pl-4 text-[13px] text-fg-muted marker:text-brand">{M.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
      <div>
        <h3 className="eyebrow mb-2">Available files</h3>
        <ul className="space-y-1">
          {getVariant(session?.language ?? DEFAULT_LANGUAGE).files.map((f) => (
            <li key={f.path}>
              <button type="button" onClick={() => openFile(f.path)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-fg-muted hover:bg-ink-700 hover:text-fg">
                <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="font-mono">{f.path}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="eyebrow mb-2">Checklist</h3>
        <MissionProgress />
      </div>
    </section>
  );
}
