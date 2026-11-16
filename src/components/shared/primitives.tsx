import { FlaskConical } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function DemoBadge({ children = "Demonstration data", className }: { children?: ReactNode; className?: string }) {
  return (
    <span className={cn("chip border-warn/30 bg-warn/10 text-warn", className)}>
      <FlaskConical className="h-3 w-3" aria-hidden /> {children}
    </span>
  );
}

export function ProgressBar({ value, label, tone = "brand" }: { value: number; label: string; tone?: "brand" | "ok" }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-ink-600"
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", tone === "ok" ? "bg-ok" : "bg-gradient-to-r from-brand via-brand-violet to-brand-cyan")}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="panel mx-auto max-w-lg p-10 text-center animate-rise">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-fg-muted">{body}</p>
      <Link href={href} className="btn-primary mt-6">{cta}</Link>
    </div>
  );
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-24 text-sm text-fg-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-brand" aria-hidden />
      {label}…
    </div>
  );
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-brand-violet font-mono text-sm font-bold text-white shadow-[0_6px_18px_-6px_rgba(91,140,255,0.9)]" aria-hidden>
        {"</>"}
      </span>
      {!compact && <span className="text-[15px] font-semibold tracking-tight">AI Developer Quest</span>}
    </span>
  );
}
