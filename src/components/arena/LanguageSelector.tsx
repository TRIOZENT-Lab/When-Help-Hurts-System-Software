"use client";

import { Languages } from "lucide-react";
import { LANGUAGES } from "@/data/demo-missions";
import type { LanguageId } from "@/types/mission";
import { cn } from "@/utils/cn";

export function LanguageSelector({ value, onChange, disabled }: { value: LanguageId; onChange: (l: LanguageId) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line bg-ink-900/70 px-3 py-2">
      <span className="flex items-center gap-1.5 text-xs text-fg-muted"><Languages className="h-3.5 w-3.5" aria-hidden /> Language</span>
      <div role="radiogroup" aria-label="Programming language" className="flex gap-1 rounded-lg border border-line bg-ink-800 p-0.5">
        {LANGUAGES.map((l) => (
          <button key={l.id} type="button" role="radio" aria-checked={value === l.id} disabled={disabled} onClick={() => onChange(l.id)}
            className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition disabled:opacity-50", value === l.id ? "bg-ink-600 text-fg" : "text-fg-muted hover:text-fg")}>
            {l.label}
          </button>
        ))}
      </div>
      <span className="hidden text-[11px] text-fg-faint md:inline">Same task and tests in every language. Each language keeps its own code.</span>
    </div>
  );
}
