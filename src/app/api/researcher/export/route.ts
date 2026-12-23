import { NextResponse } from "next/server";
import { toCsv } from "@/lib/researcher/csv";
import { authorizeResearcher } from "@/lib/researcher/auth";
import { activeConsentSet, fetchAll, loadAll, passRate, pseudonym, type EventRow } from "@/lib/researcher/data";
import { buildSummary } from "@/lib/researcher/summary";
import { serverCredentialsReady } from "@/lib/server-session";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/researcher/export?type=sessions (default) | summary
 * Anonymised: no emails, usernames, display names or auth ids. Participant and session ids are
 * replaced by salted HMAC pseudonyms (RESEARCH_EXPORT_SALT). Sessions of participants whose
 * consent is withdrawn are excluded.
 */
export async function GET(req: Request) {
  const auth = await authorizeResearcher();
  if (!auth.ok) return NextResponse.json({ error: auth.error, message: auth.message }, { status: auth.status });
  if (!serverCredentialsReady()) return NextResponse.json({ error: "server_unconfigured", message: "SUPABASE_SERVICE_ROLE_KEY is not set on the server." }, { status: 503 });
  const salt = process.env.RESEARCH_EXPORT_SALT;
  if (!salt || salt.length < 16) return NextResponse.json({ error: "server_unconfigured", message: "RESEARCH_EXPORT_SALT (at least 16 characters) must be set to export data." }, { status: 503 });

  const type = new URL(req.url).searchParams.get("type") ?? "sessions";
  const headers = { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="aidq-${type}-${new Date().toISOString().slice(0, 10)}.csv"` };

  try {
    if (type === "summary") {
      const s = await buildSummary();
      const rows: Record<string, unknown>[] = [
        { metric: "participants_total", condition: "", value: s.totals.participants },
        { metric: "participants_with_active_consent", condition: "", value: s.totals.withActiveConsent },
        { metric: "sessions_total", condition: "", value: s.totals.sessions },
        { metric: "sessions_completed", condition: "", value: s.totals.completed },
        { metric: "sessions_abandoned", condition: "", value: s.totals.abandoned },
        { metric: "ai_interactions", condition: "", value: s.ai.interactions },
        { metric: "ai_failed_responses", condition: "", value: s.ai.failed },
        { metric: "ai_avg_latency_ms", condition: "", value: s.ai.avgLatencyMs },
        { metric: "submissions_final", condition: "", value: s.submissions.final },
        { metric: "execution_runs", condition: "", value: s.execution.runs },
        ...s.conditions.flatMap((c) => [
          { metric: "sessions", condition: c.id, value: c.suppressed ? "suppressed" : c.sessions },
          { metric: "sessions_completed", condition: c.id, value: c.suppressed ? "suppressed" : c.completed },
          { metric: "ai_prompts", condition: c.id, value: c.suppressed ? "suppressed" : c.aiPrompts },
        ]),
      ];
      return new NextResponse(toCsv(["metric", "condition", "value"], rows), { headers });
    }
    if (type !== "sessions") return NextResponse.json({ error: "bad_request", message: "type must be sessions or summary." }, { status: 400 });

    const admin = createAdminClient();
    const { participants, consents, sessions, ai, subs, runs } = await loadAll(admin);
    const events = await fetchAll<EventRow>(admin, "interaction_events", "event_id, session_id, event_type", "event_id", 500_000);
    const consenting = activeConsentSet(consents);
    const skill = new Map(participants.map((p) => [p.id, p.skill_level]));
    const group = <T extends { session_id: string }>(rows: T[]) => {
      const m = new Map<string, T[]>();
      for (const r of rows) (m.get(r.session_id) ?? m.set(r.session_id, []).get(r.session_id)!).push(r);
      return m;
    };
    const aiBy = group(ai);
    const subsBy = group(subs);
    const runsBy = group(runs);
    const eventsBy = group(events);

    const rows = sessions
      .filter((s) => consenting.has(s.participant_id))
      .map((s) => {
        const myAi = aiBy.get(s.id) ?? [];
        const lat = myAi.map((a) => a.response_latency).filter((n): n is number => typeof n === "number");
        const mySubs = subsBy.get(s.id) ?? [];
        const final = mySubs.find((x) => x.submission_status === "final");
        const myRuns = runsBy.get(s.id) ?? [];
        const lastRate = myRuns.length ? passRate(myRuns[myRuns.length - 1].test_summary) : null;
        const myEvents = eventsBy.get(s.id) ?? [];
        return {
          participant_pseudo: pseudonym(salt, "participant", s.participant_id),
          session_pseudo: pseudonym(salt, "session", s.id),
          skill_level: skill.get(s.participant_id) ?? "",
          condition_id: s.condition_id,
          task_id: s.task_id,
          task_version_id: s.task_version_id,
          session_status: s.session_status,
          started_at: s.started_at,
          paused_at: s.paused_at,
          resumed_at: s.resumed_at,
          completed_at: s.completed_at,
          ai_prompts: myAi.length,
          ai_failed_responses: myAi.filter((a) => a.response === null).length,
          ai_avg_latency_ms: lat.length ? Math.round(lat.reduce((a, b) => a + b, 0) / lat.length) : "",
          submissions_draft: mySubs.filter((x) => x.submission_status === "draft").length,
          submissions_final: mySubs.filter((x) => x.submission_status === "final").length,
          final_language: final?.language ?? "",
          execution_runs: myRuns.length,
          last_run_passed: lastRate?.passed ?? "",
          last_run_total: lastRate?.total ?? "",
          events_total: myEvents.length,
          events_tests_run: myEvents.filter((e) => e.event_type === "tests_run").length,
          events_code_edited: myEvents.filter((e) => e.event_type === "code_edited").length,
        };
      });
    const columns = ["participant_pseudo", "session_pseudo", "skill_level", "condition_id", "task_id", "task_version_id", "session_status", "started_at", "paused_at", "resumed_at", "completed_at", "ai_prompts", "ai_failed_responses", "ai_avg_latency_ms", "submissions_draft", "submissions_final", "final_language", "execution_runs", "last_run_passed", "last_run_total", "events_total", "events_tests_run", "events_code_edited"];
    return new NextResponse(toCsv(columns, rows), { headers });
  } catch (e) {
    console.error("[researcher/export]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "database", message: "The export could not be generated." }, { status: 500 });
  }
}
