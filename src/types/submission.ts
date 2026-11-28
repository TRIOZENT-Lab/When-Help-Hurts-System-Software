import type { LanguageId } from "./mission";

export type TestStatus = "passed" | "failed";

export interface TestResult {
  testId: string;
  status: TestStatus;
  message?: string;
}

export interface TestRun {
  id: string;
  at: string;
  durationMs: number;
  results: TestResult[];
  codeSnapshot: string;
  language: LanguageId;
  /** Always true in the prototype: results come from pattern-based demo checks, not code execution. */
  simulated: true;
  note?: string;
}

export interface Submission {
  id: string;
  submittedAt: string;
  codeSnapshot: string;
  language: LanguageId;
  elapsedSec: number;
}
