import type { LeaderboardCategory, LeaderboardScope } from "@/types/leaderboard";

export const LEADERBOARD_SCOPE: LeaderboardScope = {
  missionId: "mission-01",
  missionTitle: "Mission 01: The Bug Hunter",
  version: "task v0.1",
  condition: "Demo condition (synthetic)",
};

export const SPEED_MIN_CORRECTNESS = 100;

export const CATEGORIES: LeaderboardCategory[] = [
  { id: "accuracy", title: "Accuracy Champion", short: "Correctness of the final submission.", logic: "Share of tests passing on the final submitted code. Intermediate failed runs are not counted as mistakes.", unit: "%" },
  { id: "reliability", title: "Reliability Champion", short: "Steady, regression-free progress.", logic: "Starts at 100 and loses points when a later run breaks something an earlier run had passing. Failed runs on the way to a fix are not penalised.", unit: "pts" },
  { id: "speed", title: "Speed Champion", short: "Time to a fully correct solution.", logic: `Ranks active working time, but only among submissions that meet the ${SPEED_MIN_CORRECTNESS}% correctness threshold. Paused time is excluded.`, unit: "min" },
  { id: "verification", title: "Verification Champion", short: "Checking the work.", logic: "Points for defined verification activities: running tests after edits, testing the final code, and covering edge-case and validation tests.", unit: "pts" },
  { id: "quality", title: "Code Quality Champion", short: "Readable, maintainable solutions.", logic: "Demonstration heuristic over the submitted code (clarity, input validation, comments). A real study would define this with a rubric.", unit: "pts" },
];

export const SYNTHETIC_NAMES = [
  "Steady-Kernel-1042", "Bright-Falcon-2210", "Lucid-Vector-3377", "Calm-Otter-4120", "Keen-Parser-5591", "Patient-Heron-6034",
  "Nimble-Cipher-7188", "Careful-Lynx-8205", "Quiet-Maple-9017", "Curious-Kernel-1530", "Sharp-Otter-2764", "Gentle-Vector-3891",
];
