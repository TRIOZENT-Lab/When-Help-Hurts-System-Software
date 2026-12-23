import type { ConditionRow, ResearchSummary } from "@/types/research";
import { createAdminClient } from "@/lib/supabase/admin";
import { activeConsentSet, loadAll, MIN_CELL_SIZE, passRate } from "./data";

/** Aggregate-only statistics with small-cell suppression. Never includes participant identity. */
export async function buildSummary(): Promise<ResearchSummary> {
  const admin = createAdminClient();
  const { participants, consents, sessions, ai, subs, runs, conditions } = await loadAll(admin);
  const consenting = activeConsentSet(consents);
  const count = (s: string) => sessions.filter((x) => x.session_status === s).length;

  const sessionCondition = new Map(sessions.map((s) => [s.id, s.condition_id]));
  const rows: ConditionRow[] = conditions.map((c) => {
    const mine = sessions.filter((s) => s.condition_id === c.id);
    return {
      id: c.id,
      label: c.label,
      sessions: mine.length,
      completed: mine.filter((s) => s.session_status === "completed").length,
      abandoned: mine.filter((s) => s.session_status === "abandoned").length,
      aiPrompts: ai.filter((a) => sessionCondition.get(a.session_id) === c.id).length,
      suppressed: false,
    };
  });

  // Primary suppression: cells below the minimum size. Secondary: if exactly one cell was hidden,
  // also hide the smallest remaining one so it cannot be recovered from the totals.
  rows.forEach((r) => { if ((r.sessions ?? 0) < MIN_CELL_SIZE) r.suppressed = true; });
  if (rows.filter((r) => r.suppressed).length === 1) {
    const rest = rows.filter((r) => !r.suppressed).sort((a, b) => (a.sessions ?? 0) - (b.sessions ?? 0));
    if (rest.length > 1) rest[0].suppressed = true;
  }
  rows.forEach((r) => {
    if (r.suppressed) { r.sessions = null; r.completed = null; r.abandoned = null; r.aiPrompts = null; }
  });

  const latencies = ai.map((a) => a.response_latency).filter((n): n is number => typeof n === "number");
  const rates = runs.filter((r) => r.execution_status === "completed").map((r) => passRate(r.test_summary)).filter((x): x is { passed: number; total: number } => x !== null);

  return {
    mode: "live",
    generatedAt: new Date().toISOString(),
    minCellSize: MIN_CELL_SIZE,
    totals: { participants: participants.length, withActiveConsent: consenting.size, sessions: sessions.length, active: count("active"), paused: count("paused"), completed: count("completed"), abandoned: count("abandoned") },
    ai: {
      interactions: ai.length,
      failed: ai.filter((a) => a.response === null).length,
      sessionsUsingAi: new Set(ai.map((a) => a.session_id)).size,
      avgLatencyMs: latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null,
    },
    submissions: { draft: subs.filter((s) => s.submission_status === "draft").length, final: subs.filter((s) => s.submission_status === "final").length },
    execution: {
      runs: runs.length,
      completed: runs.filter((r) => r.execution_status === "completed").length,
      failedOrErrored: runs.filter((r) => r.execution_status !== "completed").length,
      avgPassRatePct: rates.length ? Math.round((rates.reduce((a, r) => a + r.passed / r.total, 0) / rates.length) * 1000) / 10 : null,
    },
    conditions: rows,
  };
}
