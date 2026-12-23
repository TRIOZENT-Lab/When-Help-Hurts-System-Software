import type { Achievement } from "@/types/achievement";
import type { AchievementService } from "@/services/interfaces";
import { db, dbError } from "./shared";

export const liveAchievementService: AchievementService = {
  async list() {
    const { data, error } = await db().from("achievement_definitions").select("id, title, description, criteria, xp").order("xp", { ascending: true });
    if (error) throw dbError(error, "Achievement definitions could not be loaded.");
    return (data ?? []) as Achievement[];
  },
  async listRecorded() {
    // participant_achievements is written by the server only; participants can read their own rows.
    const { data, error } = await db().from("participant_achievements").select("achievement_id");
    if (error) throw dbError(error, "Your recorded achievements could not be loaded.");
    return ((data ?? []) as { achievement_id: string }[]).map((r) => r.achievement_id);
  },
};
