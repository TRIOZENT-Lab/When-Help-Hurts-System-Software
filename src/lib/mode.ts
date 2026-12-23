import { isSupabaseConfigured } from "@/lib/supabase/env";

export type AppMode = "live" | "demo";

/**
 * "live": Supabase is configured. Real participants, consent, sessions and AI logging.
 * "demo": Supabase is not configured. Offline demonstration with simulated data only.
 * The two modes are never mixed: a live deployment that fails to reach Supabase shows an error,
 * it does not fall back to demo data.
 */
export const appMode: AppMode = isSupabaseConfigured ? "live" : "demo";
export const isLive = appMode === "live";
