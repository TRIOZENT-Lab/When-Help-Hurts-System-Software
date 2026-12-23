import { makePseudonym } from "@/utils/format";
import { CONSENT_VERSION } from "@/lib/study-config";
import { ServiceError } from "@/services/errors";
import type { ParticipantService } from "@/services/interfaces";
import { db, dbError, requireUser } from "./shared";

interface ParticipantRow {
  id: string;
  username: string;
  display_name: string | null;
  leaderboard_opt_in: boolean;
}
interface ConsentRow {
  consent_version: string;
  consent_status: string;
}

const randomPseudonym = () => makePseudonym(Math.floor(Math.random() * 90000) + 1);

async function persistDisplayName(userId: string, wanted: string | null): Promise<string> {
  let candidate = wanted ?? randomPseudonym();
  for (let attempt = 0; attempt < 8; attempt++) {
    const { error } = await db().from("participants").update({ display_name: candidate }).eq("id", userId);
    if (!error) return candidate;
    if (error.code !== "23505") throw dbError(error, "Your pseudonym could not be saved.");
    candidate = randomPseudonym(); // unique-name conflict: try another one
  }
  throw new ServiceError("conflict", "Could not find a free pseudonym. Please try again.");
}

export const liveParticipantService: ParticipantService = {
  async load() {
    const user = await requireUser();
    const { data: row, error } = await db().from("participants").select("id, username, display_name, leaderboard_opt_in").eq("id", user.id).maybeSingle();
    if (error) throw dbError(error, "Your participant profile could not be loaded.");
    const p = row as ParticipantRow | null;
    if (!p) throw new ServiceError("not_found", "Your participant profile was not found. Please log out and back in, or contact the researchers.");

    const { data: consentRows, error: cErr } = await db().from("consent_records").select("consent_version, consent_status").order("consented_at", { ascending: false }).limit(1);
    if (cErr) throw dbError(cErr, "Your consent status could not be loaded.");
    const latest = ((consentRows ?? []) as ConsentRow[])[0];
    const granted = latest?.consent_status === "granted";
    // Consent given to an older consent text does not cover the current one.
    const current = granted && latest.consent_version === CONSENT_VERSION;

    const displayName = p.display_name ?? (await persistDisplayName(user.id, null));
    return {
      participant: {
        id: user.id,
        username: p.username,
        displayName,
        consent: {
          research: current,
          publicLeaderboard: current && p.leaderboard_opt_in,
          decided: !!latest && latest.consent_status === "withdrawn",
          version: latest?.consent_version,
          withdrawn: latest?.consent_status === "withdrawn",
        },
      },
    };
  },

  generatePseudonym: randomPseudonym,

  async saveDisplayName(name) {
    const user = await requireUser();
    return persistDisplayName(user.id, name);
  },

  async grantConsent(publicLeaderboard) {
    await requireUser();
    const { error } = await db().from("consent_records").insert({ consent_version: CONSENT_VERSION, consent_status: "granted" });
    if (error) throw dbError(error, "Your consent could not be saved. Nothing was recorded; please try again.");
    if (publicLeaderboard) {
      const user = await requireUser();
      const { error: lbErr } = await db().from("participants").update({ leaderboard_opt_in: true }).eq("id", user.id);
      if (lbErr) throw dbError(lbErr, "Consent was saved, but the leaderboard preference could not be saved.");
    }
  },

  async withdrawConsent() {
    await requireUser();
    const { error } = await db().rpc("withdraw_consent");
    if (error) throw dbError(error, "Consent could not be withdrawn. Please try again, or contact the researchers.");
  },

  async setLeaderboardOptIn(value) {
    const user = await requireUser();
    const { error } = await db().from("participants").update({ leaderboard_opt_in: value }).eq("id", user.id);
    if (error) {
      if (error.code === "42501") throw new ServiceError("consent_required", "Active research consent is required to appear on the leaderboard.");
      throw dbError(error, "Your leaderboard preference could not be saved.");
    }
  },
};
