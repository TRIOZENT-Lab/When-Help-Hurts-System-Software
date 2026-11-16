export interface Achievement {
  id: string;
  title: string;
  description: string;
  /** How the badge is earned (participation event, never speed). */
  criteria: string;
  xp: number;
}

export interface AchievementStatus extends Achievement {
  earned: boolean;
}
