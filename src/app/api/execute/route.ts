import { NextResponse } from "next/server";
import { allMissionFiles, getVariant, sourceFile } from "@/data/demo-missions";
import { getExecutionProvider } from "@/lib/execution/provider";
import { authorizeSession, serverCredentialsReady } from "@/lib/server-session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { LanguageId } from "@/types/mission";
import type { ExecutedTestRun } from "@/types/submission";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LANGS: LanguageId[] = ["javascript", "python", "java", "cpp"];

export async function GET() {
  const { provider, reason } = getExecutionProvider();
  return NextResponse.json(provider ? { available: true, provider: provider.id } : { available: false, reason });
}

/**
 * Runs the mission tests through a configured sandbox provider and records the result.
 * Without a provider this returns 501 and writes NOTHING: no simulated results, no fake records.
 */
export async function POST(req: Request) {
  let body: { sessionId?: unknown; language?: LanguageId; files?: Record<string, string> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const auth = await authorizeSession(body.sessionId, { requireActive: true });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { provider, reason } = getExecutionProvider();
  if (!provider) return NextResponse.json({ error: "execution_unavailable", message: reason }, { status: 501 });
  if (!body.language || !LANGS.includes(body.language) || !provider.supportedLanguages.includes(body.language)) {
    return NextResponse.json({ error: "unsupported_language", message: "This language is not supported by the configured execution provider." }, { status: 400 });
  }
  if (!serverCredentialsReady()) return NextResponse.json({ error: "logging_unavailable", message: "Server credentials needed to record the run are missing." }, { status: 503 });

  const variant = getVariant(body.language);
  const sourcePath = sourceFile(body.language).path;
  const code = typeof body.files?.[sourcePath] === "string" ? body.files[sourcePath] : "";
  if (!code || code.length > 100_000) return NextResponse.json({ error: "bad_request", message: "Source code is missing or too large." }, { status: 400 });

  // Read-only mission files (tests) come from the server's copy, never from the browser.
  const files: Record<string, string> = Object.fromEntries(allMissionFiles().filter((f) => variant.files.some((v) => v.path === f.path)).map((f) => [f.path, f.content]));
  files[sourcePath] = code;

  let outcome;
  try {
    outcome = await provider.run({ language: body.language, files, sourcePath, timeoutMs: 10_000 });
  } catch (e) {
    console.error("[execute] provider failure:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "execution_failed", message: "The sandbox provider failed. No result was recorded." }, { status: 502 });
  }

  const admin = createAdminClient();
  const { userId, sessionId, taskId } = auth.value;
  const { data: sub, error: subErr } = await admin
    .from("submissions")
    .insert({ session_id: sessionId, participant_id: userId, task_id: taskId, language: body.language, code_snapshot: code, submission_status: "draft" })
    .select("submission_id")
    .single();
  if (subErr || !sub) return NextResponse.json({ error: "logging_failed", message: "The run could not be recorded." }, { status: 500 });

  const passed = outcome.tests.filter((t) => t.status === "passed").length;
  const total = outcome.tests.length;
  const { data: run, error: runErr } = await admin
    .from("execution_runs")
    .insert({
      session_id: sessionId,
      submission_id: (sub as { submission_id: string }).submission_id,
      execution_status: outcome.status,
      test_summary: { provider: provider.id, passed, total, results: outcome.tests },
      execution_time: Math.max(0, Math.round(outcome.durationMs)),
    })
    .select("run_id, created_at")
    .single();
  if (runErr || !run) return NextResponse.json({ error: "logging_failed", message: "The run could not be recorded." }, { status: 500 });

  const result: ExecutedTestRun = {
    id: (run as { run_id: string }).run_id,
    kind: "executed",
    simulated: false,
    at: (run as { created_at: string }).created_at,
    durationMs: Math.round(outcome.durationMs),
    results: outcome.tests,
    codeSnapshot: code,
    language: body.language,
    provider: provider.id,
    passed,
    total,
    note: outcome.status === "completed" ? undefined : outcome.message ?? `Execution ${outcome.status}.`,
  };
  return NextResponse.json({ run: result });
}
