export type LeaderboardCategoryId = "accuracy" | "reliability" | "speed" | "verification" | "quality";

export interface LeaderboardCategory {
  id: LeaderboardCategoryId;
  title: string;
  short: string;
  logic: string;
  unit: string;
}

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  isSelf?: boolean;
}

export interface CategoryBoard {
  category: LeaderboardCategory;
  entries: LeaderboardEntry[];
  /** Participant's own standing, shown privately when they have not opted into public ranking. */
  self?: { rank: number; score: number; eligible: boolean; reason?: string; isPublic: boolean };
}

export interface LeaderboardScope {
  missionId: string;
  missionTitle: string;
  version: string;
  condition: string;
}
