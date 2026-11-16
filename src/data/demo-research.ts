import type { ResearchSummary } from "@/types/research";

/** SYNTHETIC DEMONSTRATION DATA. No real participants. */
export const DEMO_RESEARCH: ResearchSummary = {
  totalParticipants: 148,
  activeSessions: 9,
  completedSessions: 117,
  dropouts: 22,
  taskCompletion: [
    { label: "Mission 01: The Bug Hunter", value: 79 },
    { label: "Mission 02: The Refactor Run", value: 54 },
    { label: "Mission 03: The Silent Failure", value: 31 },
  ],
  conditions: [
    { id: "A", label: "Condition A: standard assistant", n: 50, completion: 82, avgTestRuns: 3.4, avgAiPrompts: 4.1 },
    { id: "B", label: "Condition B: assistant with verification prompts", n: 49, completion: 78, avgTestRuns: 4.6, avgAiPrompts: 3.7 },
    { id: "C", label: "Condition C: no assistant", n: 49, completion: 76, avgTestRuns: 3.9, avgAiPrompts: 0 },
  ],
  testStats: { avgRuns: 3.9, firstRunPassRate: 22, finalPassRate: 81, avgMinutes: 17.6 },
  aiStats: { avgPrompts: 3.9, participantsUsingAi: 99, avgResponseSeconds: 4.2, verifiedAfterAi: 68 },
};
