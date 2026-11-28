import type { Achievement, AchievementStatus } from "@/types/achievement";
import type { ChatMessage, InteractionEvent } from "@/types/interaction";
import type { CategoryBoard, LeaderboardScope } from "@/types/leaderboard";
import type { LanguageId, Mission } from "@/types/mission";
import type { Participant } from "@/types/participant";
import type { ResearchSummary } from "@/types/research";
import type { StudySession } from "@/types/session";
import type { Submission, TestRun } from "@/types/submission";

/** Replace each mock with an HTTP-backed implementation of the same interface later. */
export interface ParticipantService {
  createParticipant(): Promise<Participant>;
  generatePseudonym(): string;
}

export interface StudySessionService {
  createSession(missionId: string): Promise<StudySession>;
  submit(session: StudySession): Promise<Submission>;
}

export interface MissionService {
  listMissions(): Promise<Mission[]>;
  getMission(id: string): Promise<Mission | undefined>;
}

export interface AIChatRequest {
  history: ChatMessage[];
  prompt: string;
  files: Record<string, string>;
  language: LanguageId;
}

export interface AIChatService {
  /** Whether a live free model is configured on the server. */
  getStatus(): Promise<{ live: boolean }>;
  send(req: AIChatRequest): Promise<ChatMessage>;
}

export interface CodeExecutionService {
  /** Prototype: pattern-based simulation, no code is executed. */
  runTests(missionId: string, files: Record<string, string>, language: LanguageId): Promise<TestRun>;
}

export interface AchievementService {
  list(): Promise<Achievement[]>;
  evaluate(session: StudySession | null): AchievementStatus[];
}

export interface LeaderboardService {
  getScope(): LeaderboardScope;
  getBoards(session: StudySession | null, optedIn: boolean, displayName: string): CategoryBoard[];
}

export interface ResearchAnalyticsService {
  getSummary(): Promise<ResearchSummary>;
}

/** Hook point for a future backend event recorder. The mock keeps events in memory only. */
export interface EventRecorder {
  record(event: InteractionEvent): void;
}
