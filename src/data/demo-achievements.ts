import type { Achievement } from "@/types/achievement";

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-mission", title: "First Mission", description: "Complete your first mission.", criteria: "Submit a solution to any mission.", xp: 100 },
  { id: "test-explorer", title: "Test Explorer", description: "Perform the required test activities.", criteria: "Run the verification tests at least twice.", xp: 80 },
  { id: "edge-case-explorer", title: "Edge-Case Explorer", description: "Complete an edge-case verification activity.", criteria: "Run tests after editing code, so edge-case results reflect your change.", xp: 80 },
  { id: "debugging-journey", title: "Debugging Journey", description: "Complete a repair activity.", criteria: "A later test run shows fewer failing tests than an earlier run.", xp: 120 },
  { id: "mission-completed", title: "Mission Completed", description: "Submit a completed mission.", criteria: "Submit after working through the required stages.", xp: 100 },
  { id: "consistent-contributor", title: "Consistent Contributor", description: "Complete all required study stages.", criteria: "Finish every required objective, with or without AI help.", xp: 150 },
];

export const MILESTONES = [
  { id: "ms1", label: "Onboarding complete", xpAt: 0 },
  { id: "ms2", label: "First verification run", xpAt: 80 },
  { id: "ms3", label: "Mission submitted", xpAt: 280 },
  { id: "ms4", label: "All stages complete", xpAt: 630 },
] as const;

/** Synthetic history shown alongside the participant's own activity. */
export const DEMO_HISTORY = [
  { id: "h1", title: "Onboarding finished", detail: "Demonstration entry" },
  { id: "h2", title: "Tutorial walkthrough viewed", detail: "Demonstration entry" },
];
