export interface ConsentState {
  /** Required to take part in the study. Frontend state only in this prototype. */
  research: boolean;
  /** Separate, optional permission to appear on the public pseudonymous leaderboard. */
  publicLeaderboard: boolean;
  decided: boolean;
}

export interface Participant {
  /** Synthetic, non-identifying id. Never a real participant identifier. */
  id: string;
  displayName: string;
  consent: ConsentState;
}
