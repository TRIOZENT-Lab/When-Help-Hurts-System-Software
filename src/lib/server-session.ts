import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AuthedSession {
  userId: string;
  sessionId: string;
  conditionId: string;
  taskId: string;
  status: string;
}

export type AuthResult =
  | { ok: true; value: AuthedSession; supabase: ReturnType<typeof createClient> }
  | { ok: false; status: number; error: string; message?: string };

/**
 * Verifies the signed-in participant owns the session and has active consent.
 * Identity comes from the Supabase auth cookie only, never from the request body.
 */
export async function authorizeSession(sessionId: unknown, opts: { requireActive: boolean }): Promise<AuthResult> {
  if (typeof sessionId !== "string" || !UUID_RE.test(sessionId)) return { ok: false, status: 400, error: "bad_request", message: "A valid sessionId is required." };
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user || user.is_anonymous) return { ok: false, status: 401, error: "unauthenticated" };

  const { data: row, error } = await supabase
    .from("study_sessions")
    .select("id, participant_id, condition_id, task_id, session_status")
    .eq("id", sessionId)
    .eq("participant_id", user.id)
    .maybeSingle();
  if (error) return { ok: false, status: 500, error: "database" };
  if (!row) return { ok: false, status: 404, error: "session_not_found" };
  const s = row as { id: string; condition_id: string; task_id: string; session_status: string };

  const { data: consent, error: cErr } = await supabase.rpc("has_active_consent", { p_participant: user.id });
  if (cErr) return { ok: false, status: 500, error: "database" };
  if (consent !== true) return { ok: false, status: 403, error: "consent_required" };
  if (opts.requireActive && s.session_status !== "active") return { ok: false, status: 409, error: "session_not_active" };

  return { ok: true, value: { userId: user.id, sessionId: s.id, conditionId: s.condition_id, taskId: s.task_id, status: s.session_status }, supabase };
}

export function serverCredentialsReady(): boolean {
  try {
    createAdminClient();
    return true;
  } catch {
    return false;
  }
}
