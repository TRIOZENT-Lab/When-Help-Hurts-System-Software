import { CURRENT_MISSION, sourceFile } from "@/data/demo-missions";
import { ServiceError } from "@/services/errors";
import type { StudySessionService } from "@/services/interfaces";
import type { ChatMessage } from "@/types/interaction";
import type { StudySession } from "@/types/session";
import type { Submission, TestRun } from "@/types/submission";
import type { LanguageId } from "@/types/mission";
import { buildEditorState, buildProgressState, db, dbError, mapStatus, missionIdFor, parseState, requireUser, type SessionRow, type SessionStateRow } from "./shared";

const SESSION_COLUMNS = "id, task_id, task_version_id, session_status, started_at, condition_id";

export interface ActiveTaskVersion {
  id: string;
  taskId: string;
  versionLabel: string;
  title: string;
}

/** Always read the active task version from Supabase; never rely on a hardcoded id. */
export async function getActiveTaskVersion(taskId: string = CURRENT_MISSION.id): Promise<ActiveTaskVersion> {
  const { data, error } = await db()
    .from("task_versions")
    .select("id, task_id, version_label, tasks(title)")
    .eq("task_id", taskId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw dbError(error, "The active mission version could not be loaded.");
  const row = ((data ?? []) as unknown as { id: string; task_id: string; version_label: string; tasks: { title: string } | { title: string }[] | null }[])[0];
  if (!row) throw new ServiceError("not_found", "No active version of this mission is configured in the study database.");
  const tasks = Array.isArray(row.tasks) ? row.tasks[0] : row.tasks;
  return { id: row.id, taskId: row.task_id, versionLabel: row.version_label, title: tasks?.title ?? CURRENT_MISSION.title };
}

interface InteractionRow {
  interaction_id: string;
  prompt: string;
  response: string | null;
  model_name: string | null;
  created_at: string;
}
interface SubmissionRow {
  submission_id: string;
  language: string;
  code_snapshot: string | null;
  submitted_at: string;
  submission_status: string;
}
interface RunRow {
  run_id: string;
  submission_id: string;
  execution_status: string;
  test_summary: unknown;
  execution_time: number | null;
  created_at: string;
}

function messagesFrom(rows: InteractionRow[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const r of rows) {
    out.push({ id: `ai-${r.interaction_id}-p`, role: "participant", content: r.prompt, timestamp: r.created_at });
    out.push(
      r.response
        ? { id: `ai-${r.interaction_id}-a`, role: "assistant", content: r.response, timestamp: r.created_at, source: "live", model: r.model_name ?? undefined }
        : { id: `ai-${r.interaction_id}-a`, role: "assistant", content: "No response was received for this prompt.", timestamp: r.created_at, source: "error" },
    );
  }
  return out;
}

function runsFrom(runs: RunRow[], subs: SubmissionRow[]): TestRun[] {
  const out: TestRun[] = [];
  for (const r of runs) {
    const sub = subs.find((s) => s.submission_id === r.submission_id);
    const summary = (typeof r.test_summary === "object" && r.test_summary !== null ? r.test_summary : {}) as { results?: { testId: string; status: "passed" | "failed"; message?: string }[]; passed?: number; total?: number; provider?: string };
    const results = Array.isArray(summary.results) ? summary.results : [];
    out.push({
      id: r.run_id,
      kind: "executed",
      simulated: false,
      at: r.created_at,
      durationMs: r.execution_time ?? 0,
      results,
      codeSnapshot: sub?.code_snapshot ?? "",
      language: (sub?.language as LanguageId) ?? "javascript",
      provider: summary.provider ?? "sandbox",
      passed: typeof summary.passed === "number" ? summary.passed : results.filter((x) => x.status === "passed").length,
      total: typeof summary.total === "number" ? summary.total : results.length,
    });
  }
  return out;
}

async function hydrate(row: SessionRow): Promise<StudySession> {
  const [stateRes, aiRes, subRes, runRes] = await Promise.all([
    db().from("session_state").select("editor_state, progress_state, active_mission_stage").eq("session_id", row.id).maybeSingle(),
    db().from("ai_interactions").select("interaction_id, prompt, response, model_name, created_at").eq("session_id", row.id).order("created_at", { ascending: true }),
    db().from("submissions").select("submission_id, language, code_snapshot, submitted_at, submission_status").eq("session_id", row.id).order("submitted_at", { ascending: true }),
    db().from("execution_runs").select("run_id, submission_id, execution_status, test_summary, execution_time, created_at").eq("session_id", row.id).order("created_at", { ascending: true }),
  ]);
  if (stateRes.error) throw dbError(stateRes.error, "Your saved work could not be loaded.");
  if (aiRes.error) throw dbError(aiRes.error, "Your AI conversation could not be loaded.");
  if (subRes.error) throw dbError(subRes.error, "Your submissions could not be loaded.");
  if (runRes.error) throw dbError(runRes.error, "Your test runs could not be loaded.");

  const state = stateRes.data as SessionStateRow | null;
  const parsed = parseState(state?.editor_state, state?.progress_state);
  const subs = (subRes.data ?? []) as SubmissionRow[];
  const final = subs.find((s) => s.submission_status === "final");
  const submission: Submission | undefined = final
    ? { id: final.submission_id, submittedAt: final.submitted_at, codeSnapshot: final.code_snapshot ?? "", language: final.language as LanguageId, elapsedSec: parsed.elapsedSec }
    : undefined;

  return {
    id: row.id,
    missionId: missionIdFor(row.task_id),
    mode: "live",
    status: mapStatus(row.session_status),
    language: parsed.language,
    elapsedSec: parsed.elapsedSec,
    files: parsed.files,
    activeFile: parsed.activeFile,
    openedFiles: parsed.openedFiles,
    briefRead: parsed.briefRead,
    messages: messagesFrom((aiRes.data ?? []) as InteractionRow[]),
    testRuns: runsFrom((runRes.data ?? []) as RunRow[], subs),
    submission,
    events: [],
    startedAt: row.started_at,
    taskId: row.task_id,
    taskVersionId: row.task_version_id,
  };
}

async function fetchOpenSession(userId: string, taskId: string): Promise<SessionRow | null> {
  const { data, error } = await db().from("study_sessions").select(SESSION_COLUMNS).eq("participant_id", userId).eq("task_id", taskId).in("session_status", ["active", "paused"]).limit(1);
  if (error) throw dbError(error, "Your session could not be loaded.");
  return ((data ?? []) as SessionRow[])[0] ?? null;
}

export const liveStudySessionService: StudySessionService = {
  async createSession(missionId) {
    const user = await requireUser();
    const { data: consent, error: cErr } = await db().rpc("has_active_consent", { p_participant: user.id });
    if (cErr) throw dbError(cErr, "Your consent status could not be verified.");
    if (consent !== true) throw new ServiceError("consent_required", "Active research consent is required before you can start the mission.");

    const version = await getActiveTaskVersion(missionId);
    const { data, error } = await db().rpc("create_study_session", { p_task_version_id: version.id });
    if (error) {
      if (error.code === "23505") {
        // The unique open-session constraint fired: this participant already has an open session.
        const existing = await fetchOpenSession(user.id, version.taskId);
        if (existing) return hydrate(existing);
        throw new ServiceError("conflict", "A session is already open. Please reload the page.");
      }
      if (error.code === "42501") throw new ServiceError("consent_required", "Active research consent is required before you can start the mission.");
      throw dbError(error, "The mission could not be started. Please try again.");
    }
    const created = (Array.isArray(data) ? data[0] : data) as SessionRow | null;
    if (!created?.id) throw new ServiceError("database", "The mission could not be started. Please try again.");

    const first = sourceFile("javascript");
    const session = await hydrate(created);
    // Persist the initial editor state so a reload restores exactly what the participant saw.
    await liveStudySessionService.saveState({ ...session, activeFile: first.path, openedFiles: [first.path] });
    return { ...session, activeFile: first.path, openedFiles: [first.path] };
  },

  async loadLatest(missionId) {
    const user = await requireUser();
    const { data, error } = await db().from("study_sessions").select(SESSION_COLUMNS).eq("participant_id", user.id).eq("task_id", missionId).order("created_at", { ascending: false }).limit(1);
    if (error) throw dbError(error, "Your session could not be loaded.");
    const row = ((data ?? []) as SessionRow[])[0];
    return row ? hydrate(row) : null;
  },

  async load(sessionId) {
    const user = await requireUser();
    // RLS already restricts rows to the owner; the explicit filter makes the intent unmistakable.
    const { data, error } = await db().from("study_sessions").select(SESSION_COLUMNS).eq("id", sessionId).eq("participant_id", user.id).maybeSingle();
    if (error) throw dbError(error, "Your session could not be loaded.");
    return data ? hydrate(data as SessionRow) : null;
  },

  async saveState(session) {
    const { error } = await db()
      .from("session_state")
      .update({ editor_state: buildEditorState(session), progress_state: buildProgressState(session) })
      .eq("session_id", session.id);
    if (error) throw dbError(error, "Your work could not be saved to the server. It is still in this tab.");
  },

  async setStatus(sessionId, status) {
    const { error } = await db().from("study_sessions").update({ session_status: status }).eq("id", sessionId);
    if (error) throw dbError(error, status === "paused" ? "The session could not be paused." : "The session could not be resumed.");
  },

  async submit(session) {
    const user = await requireUser();
    const path = sourceFile(session.language).path;
    const code = session.files[path] ?? "";
    // Save the final editor state first: once the session is completed it can no longer be updated.
    await liveStudySessionService.saveState(session);

    // Retry-safe: the database allows one final submission per session, so look before inserting.
    const { data: existing, error: eErr } = await db().from("submissions").select("submission_id, language, code_snapshot, submitted_at").eq("session_id", session.id).eq("submission_status", "final").limit(1);
    if (eErr) throw dbError(eErr, "Your submission could not be checked. Nothing was submitted; please try again.");
    let row = ((existing ?? []) as SubmissionRow[])[0];

    if (!row) {
      const { data, error } = await db()
        .from("submissions")
        .insert({ session_id: session.id, task_id: session.taskId ?? CURRENT_MISSION.id, language: session.language, code_snapshot: code, submission_status: "final" })
        .select("submission_id, language, code_snapshot, submitted_at, submission_status")
        .single();
      if (error) {
        if (error.code === "23505") throw new ServiceError("conflict", "This session already has a final submission.");
        throw dbError(error, "Your submission could not be saved. Nothing was submitted; please try again.");
      }
      row = data as SubmissionRow;
    }

    const { error: doneErr } = await db().from("study_sessions").update({ session_status: "completed" }).eq("id", session.id).eq("participant_id", user.id);
    if (doneErr) {
      throw new ServiceError("database", "Your code was saved, but the session could not be marked complete. Press Submit again to finish.", { cause: doneErr });
    }
    return { id: row.submission_id, submittedAt: row.submitted_at, codeSnapshot: row.code_snapshot ?? code, language: row.language as LanguageId, elapsedSec: session.elapsedSec };
  },
};
