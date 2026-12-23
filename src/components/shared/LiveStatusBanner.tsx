"use client";

import { FlaskConical, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useQuest } from "@/hooks/use-quest";

/**
 * Makes the operating mode unmistakable:
 *  - demo mode: everything is simulated and nothing is saved;
 *  - live mode: connection/authentication problems are shown, never hidden behind demo data.
 */
export function LiveStatusBanner() {
  const { mode, bootError, hydrated } = useQuest();
  if (mode === "demo") {
    return (
      <div role="status" className="border-b border-warn/30 bg-warn/10 px-4 py-2 text-center text-xs text-warn">
        <FlaskConical className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
        Offline demonstration mode: Supabase is not configured. All data and results are simulated and nothing is saved.
      </div>
    );
  }
  if (hydrated && bootError) {
    return (
      <div role="alert" className="border-b border-bad/30 bg-bad/10 px-4 py-2 text-center text-xs text-bad">
        <TriangleAlert className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
        {bootError}{" "}
        <Link href="/login" className="underline">Log in again</Link>
      </div>
    );
  }
  return null;
}
