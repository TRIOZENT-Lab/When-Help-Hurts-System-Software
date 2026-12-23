/**
 * Maps the experimental condition assigned by the database to AI behaviour.
 * The server is the only place this is evaluated: the browser can never override it.
 * Unknown conditions fail closed (no AI) rather than silently giving a participant AI access.
 */
export type AiBehavior = "standard" | "verification" | "none";

export function behaviorFor(conditionId: string): AiBehavior {
  switch (conditionId) {
    case "A":
      return "standard";
    case "B":
      return "verification";
    default:
      return "none"; // "C" (no assistant) and anything unrecognised
  }
}
