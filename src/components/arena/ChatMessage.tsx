import { Bot, User } from "lucide-react";
import type { ChatMessage as Msg } from "@/types/interaction";
import { formatTime } from "@/utils/format";
import { cn } from "@/utils/cn";

function renderContent(text: string) {
  const parts = text.split(/```(?:\w+)?\n?([\s\S]*?)```/g);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <pre key={i} className="my-2 overflow-x-auto rounded-lg border border-line bg-ink-950 p-3 font-mono text-xs leading-relaxed text-fg">{p.trim()}</pre>
    ) : (
      <p key={i} className="whitespace-pre-wrap">{p.trim()}</p>
    ),
  );
}

export function ChatMessage({ message }: { message: Msg }) {
  const mine = message.role === "participant";
  return (
    <div className={cn("flex gap-2.5 animate-rise", mine && "flex-row-reverse")}>
      <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border", mine ? "border-brand/40 bg-brand/15 text-brand" : "border-line bg-ink-600 text-fg-muted")} aria-hidden>
        {mine ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
      </span>
      <div className={cn("max-w-[85%] space-y-1", mine && "text-right")}>
        <p className="text-[11px] text-fg-faint">
          {mine ? "You" : "AI assistant"} · {formatTime(message.timestamp)}
          {!mine && message.source === "live" && message.model && <span className="ml-1">· {message.model}</span>}
          {!mine && message.source === "demo" && <span className="ml-1 text-warn">· offline demo reply</span>}
        </p>
        <div className={cn("space-y-1 rounded-2xl border px-3.5 py-2.5 text-left text-[13px] leading-relaxed", mine ? "border-brand/30 bg-brand/10" : "border-line bg-ink-700/60 text-fg")}>
          {renderContent(message.content)}
        </div>
        {message.notice && <p className="text-[11px] text-warn">{message.notice}</p>}
      </div>
    </div>
  );
}
