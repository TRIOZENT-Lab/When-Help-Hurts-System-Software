import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

export const MIN_CELL_SIZE = Math.max(2, Number.parseInt(process.env.RESEARCH_MIN_CELL_SIZE ?? "5", 10) || 5);

export async function fetchAll<T>(admin: Admin, table: string, columns: string, orderBy: string, max = 100_000): Promise<T[]> {
  const out: T[] = [];
  const page = 1000;
  for (let from = 0; from < max; from += page) {
    const { data, error } = await admin.from(table).select(columns).order(orderBy, { ascending: true }).range(from, from + page - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    const rows = (data ?? []) as unknown as T[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

export interface SessionRow { id: string; participant_id: string; condition_id: string; task_id: string; task_version_id: string; session_status: string; started_at: string; paused_at: string | null; resumed_at: string | null; completed_at: string | null }
export interface ConsentRow { id: string; participant_id: string; consent_status: string; consented_at: string }
export interface ParticipantRow { id: string; skill_level: string | null; created_at: string }
export interface AiRow { interaction_id: string; session_id: string; response: string | null; response_latency: number | null }
export interface SubmissionRow { submission_id: string; session_id: string; submission_status: string; language: string }
export interface RunRow { run_id: string; session_id: string; submission_id: string; execution_status: string; test_summary: unknown; execution_time: number | null; created_at: string }
export interface EventRow { event_id: number; session_id: string; event_type: string }
export interface ConditionDef { id: string; label: string }

export async function loadAll(admin: Admin) {
  const [participants, consents, sessions, ai, subs, runs, conditions] = await Promise.all([
    fetchAll<ParticipantRow>(admin, "participants", "id, skill_level, created_at", "id"),
    fetchAll<ConsentRow>(admin, "consent_records", "id, participant_id, consent_status, consented_at", "id"),
    fetchAll<SessionRow>(admin, "study_sessions", "id, participant_id, condition_id, task_id, task_version_id, session_status, started_at, paused_at, resumed_at, completed_at", "id"),
    fetchAll<AiRow>(admin, "ai_interactions", "interaction_id, session_id, response, response_latency", "interaction_id"),
    fetchAll<SubmissionRow>(admin, "submissions", "submission_id, session_id, submission_status, language", "submission_id"),
    fetchAll<RunRow>(admin, "execution_runs", "run_id, session_id, submission_id, execution_status, test_summary, execution_time, created_at", "run_id"),
    fetchAll<ConditionDef>(admin, "conditions", "id, label", "id"),
  ]);
  return { participants, consents, sessions, ai, subs, runs, conditions };
}

/** Participants whose most recent consent record is "granted". */
export function activeConsentSet(consents: ConsentRow[]): Set<string> {
  const latest = new Map<string, ConsentRow>();
  for (const c of consents) {
    const cur = latest.get(c.participant_id);
    if (!cur || c.consented_at > cur.consented_at) latest.set(c.participant_id, c);
  }
  return new Set([...latest.values()].filter((c) => c.consent_status === "granted").map((c) => c.participant_id));
}

export function passRate(summary: unknown): { passed: number; total: number } | null {
  if (typeof summary !== "object" || summary === null) return null;
  const s = summary as { passed?: unknown; total?: unknown };
  return typeof s.passed === "number" && typeof s.total === "number" && s.total > 0 ? { passed: s.passed, total: s.total } : null;
}

/** HMAC pseudonym: stable within an export salt, not reversible without the secret. */
export function pseudonym(salt: string, kind: string, id: string): string {
  return createHmac("sha256", salt).update(`${kind}:${id}`).digest("hex").slice(0, 16);
}
