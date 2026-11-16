"use client";

import { Info, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { useQuest } from "@/hooks/use-quest";
import { ChatMessage } from "./ChatMessage";
import { PromptInput } from "./PromptInput";

export function AIAssistantPanel() {
  const { session, aiLoading, aiLive, sendPrompt } = useQuest();
  const endRef = useRef<HTMLDivElement>(null);
  const count = session?.messages.length ?? 0;
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [count, aiLoading]);
  const locked = !session || session.status !== "active";
  return (
    <section aria-label="AI assistant" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-brand-violet" aria-hidden /> AI assistant</h2>
        <span className={`chip ${aiLive ? "border-ok/30 text-ok" : "border-warn/30 text-warn"}`}>{aiLive === null ? "Checking…" : aiLive ? "Live · OpenRouter free model" : "Offline demo mode"}</span>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        <div className="flex gap-2 rounded-xl border border-line bg-ink-900/60 p-3 text-xs leading-relaxed text-fg-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <p>The assistant can be wrong. Suggestions are ideas to check, not answers to accept. Using it is optional.</p>
        </div>
        {count === 0 && <p className="py-6 text-center text-sm text-fg-faint">No messages yet. Ask something if it helps, or work on your own.</p>}
        {session?.messages.map((m) => <ChatMessage key={m.id} message={m} />)}
        {aiLoading && (
          <div className="flex items-center gap-2 text-xs text-fg-muted" role="status">
            <span className="flex gap-1" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" style={{ animationDelay: `${i * 150}ms` }} />)}</span>
            Assistant is thinking…
          </div>
        )}
        <div ref={endRef} />
      </div>
      <PromptInput onSend={(t) => void sendPrompt(t)} disabled={locked} busy={aiLoading} />
    </section>
  );
}
