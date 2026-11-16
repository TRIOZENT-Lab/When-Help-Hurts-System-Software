import type { Participant } from "@/types/participant";
import { makePseudonym } from "@/utils/format";

/** Synthetic participant. No real identifier is ever created or stored. */
export const DEMO_PARTICIPANT: Participant = {
  id: "demo-participant",
  displayName: makePseudonym(42),
  consent: { research: false, publicLeaderboard: false, decided: false },
};

export const DEMO_SESSION_ID = "demo-session";
