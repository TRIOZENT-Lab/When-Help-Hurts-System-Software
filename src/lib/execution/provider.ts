import type { LanguageId } from "@/types/mission";

/**
 * Sandbox execution abstraction.
 *
 * A real provider MUST run participant code in an isolated environment (container/microVM/remote
 * judge) with CPU, memory, process and network limits, a hard timeout, and safe output collection.
 * Participant code must NEVER be run with eval, child_process, or inside the Next.js server process.
 *
 * Planned languages: JavaScript, Python, Java, C++. No provider ships with this project: add an
 * adapter below and register it in REGISTRY, then set EXECUTION_PROVIDER=<id>.
 */
export interface ProviderTestResult {
  testId: string;
  status: "passed" | "failed";
  message?: string;
}

export interface ProviderRequest {
  language: LanguageId;
  /** Path -> content for every file the sandbox needs (participant source + read-only tests). */
  files: Record<string, string>;
  sourcePath: string;
  timeoutMs: number;
}

export interface ProviderOutcome {
  status: "completed" | "error" | "timeout";
  tests: ProviderTestResult[];
  durationMs: number;
  message?: string;
}

export interface ExecutionProvider {
  id: string;
  supportedLanguages: LanguageId[];
  run(req: ProviderRequest): Promise<ProviderOutcome>;
}

/** Register real sandbox adapters here. Intentionally empty. */
const REGISTRY: Record<string, () => ExecutionProvider> = {};

export function getExecutionProvider(): { provider: ExecutionProvider | null; reason: string } {
  const id = process.env.EXECUTION_PROVIDER?.trim();
  if (!id) {
    return { provider: null, reason: "No sandbox execution provider is configured (EXECUTION_PROVIDER is not set), so tests cannot be run." };
  }
  const factory = REGISTRY[id];
  if (!factory) {
    return { provider: null, reason: `EXECUTION_PROVIDER="${id}" is not a supported provider in this build, so tests cannot be run.` };
  }
  return { provider: factory(), reason: "" };
}
