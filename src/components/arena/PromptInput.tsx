"use client";

import { SendHorizonal } from "lucide-react";
import { useState } from "react";

export function PromptInput({ onSend, disabled, busy }: { onSend: (t: string) => void; disabled?: boolean; busy?: boolean }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim() || disabled || busy) return;
    onSend(text);
    setText("");
  };
  return (
    <div className="border-t border-line p-3">
      <label htmlFor="prompt" className="sr-only">Message to the AI assistant</label>
      <div className="flex items-end gap-2 rounded-xl border border-line bg-ink-900 p-2 focus-within:border-brand/60">
        <textarea id="prompt" rows={2} value={text} disabled={disabled} placeholder="Ask the assistant (optional)…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1 text-sm outline-none placeholder:text-fg-faint" />
        <button type="button" onClick={submit} disabled={!text.trim() || disabled || busy} className="btn-primary !px-3 !py-2" aria-label="Ask AI">
          <SendHorizonal className="h-4 w-4" aria-hidden /> <span className="hidden xl:inline">Ask AI</span>
        </button>
      </div>
      <p className="mt-1.5 px-1 text-[11px] text-fg-faint">Enter to send · Shift+Enter for a new line</p>
    </div>
  );
}
