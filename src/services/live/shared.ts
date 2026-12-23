import type { LanguageId } from "@/types/mission";
import type { SessionStatus, StudySession } from "@/types/session";
import { allMissionFiles, CURRENT_MISSION, DEFAULT_LANGUAGE, LANGUAGES, sourceFile } from "@/data/demo-missions";
import { ServiceError } from "@/services/errors";
import { createClient } from "@/lib/supabase/client";

export function db() {
  return createClient();
}

export interface DbError {
  code?: string;
  message: string;
}

export function dbError(error: DbError, fallback: string): ServiceError {
  if (error.code === "42501") return new ServiceError("forbidden", "You do not have permission to do that.", { cause: error });
  if (error.code === "PGRST301" || /JWT/i.test(error.message)) return new ServiceError("unauthenticated", "Your login has expired. Please log in again.", { cause: error });
  return new ServiceError("database", fallback, { cause: error });
}

export async function requireUser() {
  const { data, error } = await db().auth.getUser();
  if (error || !data.user || data.user.is_anonymous) {
    throw new ServiceError("unauthenticated", "You are not signed in, or your login has expired. Please log in again.", { cause: error });
  }
  return data.user;
}

// ---- Session row <-> app session mapping --------------------------------------------------

export interface SessionRow {
  id: string;
  task_id: string;
  task_version_id: string;
  session_status: string;
  started_at: string;
  condition_id?: string;
}

export interface SessionStateRow {
  editor_state: unknown;
  progress_state: unknown;
  active_mission_stage?: string | null;
}

export function mapStatus(db: string): SessionStatus {
  if (db === "completed") return "submitted";
  if (db === "paused") return "paused";
  if (db === "abandoned") return "abandoned";
  return "active";
}

const EDITOR_STATE_VERSION = 1;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isLanguage = (v: unknown): v is LanguageId => LANGUAGES.some((l) => l.id === v);

/** Only the editable source files are persisted; read-only files are regenerated from the mission. */
export function buildEditorState(s: StudySession) {
  const sources: Record<string, string> = {};
  for (const l of LANGUAGES) {
    const path = sourceFile(l.id).path;
    if (s.files[path] !== undefined) sources[path] = s.files[path];
  }
  return { version: EDITOR_STATE_VERSION, language: s.language, files: sources, activeFile: s.activeFile, openedFiles: s.openedFiles, briefRead: s.briefRead };
}

export function buildProgressState(s: StudySession) {
  return {
    version: 1,
    elapsedSec: s.elapsedSec,
    elapsedSource: "client_reported",
    savedAt: new Date().toISOString(),
  };
}

export function parseState(editor: unknown, progress: unknown) {
  const base = Object.fromEntries(allMissionFiles().map((f) => [f.path, f.content]));
  let language: LanguageId = DEFAULT_LANGUAGE;
  let activeFile = sourceFile(DEFAULT_LANGUAGE).path;
  let openedFiles = [activeFile];
  let briefRead = false;
  if (isRecord(editor) && editor.version === EDITOR_STATE_VERSION) {
    if (isLanguage(editor.language)) language = editor.language;
    if (isRecord(editor.files)) {
      for (const [path, content] of Object.entries(editor.files)) {
        if (path in base && typeof content === "string") base[path] = content;
      }
    }
    activeFile = typeof editor.activeFile === "string" && editor.activeFile in base ? editor.activeFile : sourceFile(language).path;
    openedFiles = Array.isArray(editor.openedFiles) ? editor.openedFiles.filter((p): p is string => typeof p === "string" && p in base) : [activeFile];
    if (!openedFiles.length) openedFiles = [activeFile];
    briefRead = editor.briefRead === true;
  }
  const elapsed = isRecord(progress) && typeof progress.elapsedSec === "number" && progress.elapsedSec >= 0 ? Math.floor(progress.elapsedSec) : 0;
  return { files: base, language, activeFile, openedFiles, briefRead, elapsedSec: elapsed };
}

export function missionIdFor(taskId: string): string {
  return taskId === CURRENT_MISSION.id ? CURRENT_MISSION.id : taskId;
}
