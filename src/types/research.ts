export interface ResearchSummary {
  timing?: { session_id: string; username: string; session_status: string; active_sessions: number; total_seconds: number; exit_reasons: string | null }[];
  totalParticipants: number;
  activeSessions: number;
  completedSessions: number;
  dropouts: number;
  taskCompletion: { label: string; value: number }[];
  conditions: { id: string; label: string; n: number; completion: number; avgTestRuns: number; avgAiPrompts: number }[];
  testStats: { avgRuns: number; firstRunPassRate: number; finalPassRate: number; avgMinutes: number };
  aiStats: { avgPrompts: number; participantsUsingAi: number; avgResponseSeconds: number; verifiedAfterAi: number };
}
