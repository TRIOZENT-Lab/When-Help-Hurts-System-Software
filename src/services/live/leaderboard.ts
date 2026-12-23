import { CATEGORIES } from "@/data/leaderboard-categories";
import type { LeaderboardService } from "@/services/interfaces";
import type { CategoryBoard, LeaderboardEntry } from "@/types/leaderboard";
import { db, dbError } from "./shared";
import { getActiveTaskVersion } from "./session";
import { CURRENT_MISSION } from "@/data/demo-missions";

interface BoardRow {
  display_name: string;
  tests_passed: number | null;
  tests_total: number | null;
  task_version_id: string;
}

const UNAVAILABLE: Record<string, string> = {
  reliability: "Not available: the study database does not yet record validated per-run regression data for this metric.",
  speed: "Not available: server-verified active time is not recorded, and client-reported time is not used for ranking.",
  verification: "Not available: no validated verification score is defined or stored in the study database.",
  quality: "Not available: no validated code-quality rubric is defined or stored in the study database.",
};

export const liveLeaderboardService: LeaderboardService = {
  async getScope() {
    const v = await getActiveTaskVersion();
    return { missionId: v.taskId, missionTitle: v.title || CURRENT_MISSION.title, version: v.versionLabel, condition: "All study conditions combined" };
  },

  async getBoards({ displayName, optedIn }) {
    const version = await getActiveTaskVersion();
    const { data, error } = await db()
      .from("public_leaderboard")
      .select("display_name, tests_passed, tests_total, task_version_id")
      .eq("task_version_id", version.id);
    if (error) throw dbError(error, "The leaderboard could not be loaded.");

    const scored = ((data ?? []) as BoardRow[])
      .filter((r) => r.tests_total && r.tests_total > 0 && r.tests_passed !== null)
      .map((r) => ({ name: r.display_name, score: Math.round(((r.tests_passed as number) / (r.tests_total as number)) * 1000) / 10 }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

    // Competition ranking: equal scores share a rank.
    const entries: LeaderboardEntry[] = [];
    scored.forEach((r, i) => {
      const rank = i > 0 && r.score === scored[i - 1].score ? entries[i - 1].rank : i + 1;
      entries.push({ rank, displayName: r.name, score: r.score, isSelf: optedIn && r.name === displayName });
    });

    return CATEGORIES.map((category): CategoryBoard =>
      category.id === "accuracy" ? { category, entries } : { category, entries: [], unavailable: UNAVAILABLE[category.id] },
    );
  },
};
