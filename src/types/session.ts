import type { ChatMessage, InteractionEvent } from "./interaction";
import type { Submission, TestRun } from "./submission";

export type SessionStatus = "active" | "paused" | "submitted";

export interface StudySession {
  id: string;
  missionId: string;
  status: SessionStatus;
  elapsedSec: number;
  files: Record<string, string>;
  activeFile: string;
  openedFiles: string[];
  briefRead: boolean;
  messages: ChatMessage[];
  testRuns: TestRun[];
  submission?: Submission;
  events: InteractionEvent[];
  startedAt: string;
}
