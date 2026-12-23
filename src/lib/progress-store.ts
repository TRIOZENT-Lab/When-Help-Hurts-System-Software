import { CURRENT_MISSION } from "@/data/demo-missions";
import { createClient } from "@/lib/supabase/client";
import { studySessionService } from "@/services";
import type { Participant } from "@/types/participant";
import type { StudySession } from "@/types/session";
import type { TestRun } from "@/types/submission";
import { computeAchievements, computeXp, getObjectiveStatuses, requiredProgress } from "@/utils/progress";

export const TASK_VERSION_ID = "6f1c2a10-0000-4000-8000-000000000001";
/** How many events / runs / chat messages have already reached their own tables. */
export type Synced = { events: number; runs: number; messages: number };
export type Snapshot = StudySession & { synced: Synced };

const db = () => createClient();
async function check<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}
const backupKey = (uid: string) => `aidq-backup-${uid}`;
export function backup(uid: string, s: Snapshot, dirty: boolean) {
  try { localStorage.setItem(backupKey(uid), JSON.stringify({ s, dirty })); } catch { /* storage unavailable */ }
}

export async function loadProgress(uid: string, fallback: Participant) {
  // Filter by user id: the researcher account can read everyone's rows.
  const [p, consent, row] = await Promise.all([
    check(db().from("participants").select("display_name, leaderboard_opt_in").eq("id", uid).single()),
    check(db().from("consent_records").select("consent_status").eq("participant_id", uid).order("consented_at", { ascending: false }).limit(1)),
    check(db().from("study_sessions").select("id, session_status, started_at").eq("participant_id", uid).eq("task_id", CURRENT_MISSION.id).order("created_at", { ascending: false }).limit(1).maybeSingle()),
  ]);
  if (!p) throw new Error("participant row missing");
  const participant: Participant = {
    id: uid,
    displayName: p.display_name ?? fallback.displayName,
    consent: { research: consent?.[0]?.consent_status === "granted", publicLeaderboard: p.leaderboard_opt_in, decided: !!consent?.length },
  };
  if (!row || row.session_status === "abandoned") return { participant, session: null };

  const [state, sittings] = await Promise.all([
    check(db().from("session_state").select("editor_state").eq("session_id", row.id).single()),
    check(db().from("active_sessions").select("active_seconds").eq("session_id", row.id)),
  ]);
  let saved = state!.editor_state as Partial<Snapshot>;
  try {
    const local = JSON.parse(localStorage.getItem(backupKey(uid)) ?? "null");
    // Unsaved work from an outage wins over the older database copy.
    if (local?.dirty && local.s.id === row.id && row.session_status !== "completed") saved = local.s;
  } catch { /* ignore corrupt backup */ }
  const fresh = await studySessionService.createSession(CURRENT_MISSION.id);
  const session: Snapshot = {
    ...fresh,
    synced: { events: 0, runs: 0, messages: 0 },
    ...saved,
    id: row.id,
    startedAt: row.started_at,
    status: row.session_status === "completed" ? "submitted" : (row.session_status as "active" | "paused"),
    elapsedSec: saved.submission?.elapsedSec ?? Math.floor((sittings ?? []).reduce((n, a) => n + Number(a.active_seconds), 0)),
  };
  return { participant, session };
}

export async function createRemoteSession(): Promise<Snapshot> {
  const row = await check(db().rpc("create_study_session", { p_task_version_id: TASK_VERSION_ID }));
  const fresh = await studySessionService.createSession(CURRENT_MISSION.id);
  return { ...fresh, id: (row as { id: string }).id, synced: { events: 0, runs: 0, messages: 0 } };
}

export async function saveConsent(uid: string, p: Participant) {
  if (!p.consent.research) return void (await check(db().rpc("withdraw_consent")));
  await check(db().from("consent_records").insert({ participant_id: uid, consent_version: "v0.1", consent_status: "granted" }));
  await saveProfile(uid, p);
}

export async function saveProfile(uid: string, p: Participant) {
  await check(db().from("participants").update({ display_name: p.displayName, leaderboard_opt_in: p.consent.publicLeaderboard }).eq("id", uid));
}

const summary = (r?: TestRun) => ({
  passed: r?.results.filter((x) => x.status === "passed").length ?? 0,
  total: CURRENT_MISSION.tests.length,
  results: r?.results ?? [],
});
const progress = (s: StudySession) => {
  const badges = computeAchievements(s);
  return { ...requiredProgress(s), xp: computeXp(badges), achievements: badges.filter((b) => b.earned).map((b) => b.id), objectives: getObjectiveStatuses(s) };
};

/** Sends everything not yet stored. `synced` is advanced only after a successful write. */
export async function syncSession(s: Snapshot, synced: Synced) {
  const open = s.status !== "submitted";
  while (synced.events < s.events.length) {
    const e = s.events[synced.events];
    await check(db().from("interaction_events").insert({ participant_id: (await db().auth.getUser()).data.user?.id, session_id: s.id, event_type: e.type, event_payload: { at: e.at, detail: e.detail ?? null } }));
    synced.events++;
  }
  while (synced.runs < s.testRuns.length) {
    const r = s.testRuns[synced.runs];
    await check(db().rpc("record_run", { p_session: s.id, p_language: r.language, p_code: r.codeSnapshot, p_summary: summary(r), p_ms: r.durationMs }));
    synced.runs++;
  }
  while (synced.messages < s.messages.length) {
    const q = s.messages[synced.messages];
    const a = s.messages[synced.messages + 1];
    if (q.role !== "participant") { synced.messages++; continue; }
    if (!a) break; // still waiting for the reply
    if (a.role !== "assistant") { // the reply was lost
      await check(db().rpc("record_ai", { p_session: s.id, p_prompt: q.content, p_response: null, p_model: null, p_latency: null }));
      synced.messages++;
      continue;
    }
    await check(db().rpc("record_ai", { p_session: s.id, p_prompt: q.content, p_response: a.content, p_model: a.model ?? a.source ?? null, p_latency: Math.max(0, Date.parse(a.timestamp) - Date.parse(q.timestamp)) }));
    synced.messages += 2;
  }
  const state = progress(s);
  if (state.achievements.length) await check(db().rpc("award_achievements", { p_session: s.id, p_ids: state.achievements }));
  if (!open) return;
  await check(db().from("session_state").update({ editor_state: { ...s, synced }, progress_state: state, active_mission_stage: state.objectives.find((o) => !o.done && !o.optional)?.id ?? "submit" }).eq("session_id", s.id));
  await check(db().from("study_sessions").update({ session_status: s.status }).eq("id", s.id).neq("session_status", s.status));
}

export async function submitRemote(s: Snapshot) {
  const done: Snapshot = { ...s, status: "submitted" };
  const code = s.submission!.codeSnapshot;
  const last = s.testRuns[s.testRuns.length - 1];
  await check(db().rpc("submit_session", { p_session: s.id, p_language: s.submission!.language, p_code: code, p_summary: summary(last), p_state: done, p_progress: progress(done) }));
}

