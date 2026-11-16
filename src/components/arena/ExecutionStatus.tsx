import { CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";
import { cn } from "@/utils/cn";

export type ExecState = "idle" | "running" | "passed" | "failed";

export function ExecutionStatus({ state, label }: { state: ExecState; label?: string }) {
  const map = {
    idle: { icon: CircleDashed, text: "Not run yet", cls: "text-fg-muted" },
    running: { icon: Loader2, text: "Running simulated tests…", cls: "text-brand" },
    passed: { icon: CheckCircle2, text: "All tests passed", cls: "text-ok" },
    failed: { icon: XCircle, text: "Some tests failed", cls: "text-bad" },
  }[state];
  const Icon = map.icon;
  return (
    <span role="status" className={cn("flex items-center gap-1.5 text-xs font-medium", map.cls)}>
      <Icon className={cn("h-4 w-4", state === "running" && "animate-spin")} aria-hidden /> {label ?? map.text}
    </span>
  );
}
