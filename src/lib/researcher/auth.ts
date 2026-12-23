import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Explicit allow-list from the server-only RESEARCHER_USER_IDS variable. Empty or absent = nobody. */
export function researcherAllowList(): Set<string> {
  return new Set((process.env.RESEARCHER_USER_IDS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter((s) => UUID.test(s)));
}

export type ResearcherAuth =
  | { ok: true; userId: string }
  | { ok: false; status: 401 | 403; error: string; message: string };

/** Must be called inside EVERY researcher API route. Role information from the browser is never trusted. */
export async function authorizeResearcher(): Promise<ResearcherAuth> {
  const { data } = await createClient().auth.getUser();
  const user = data.user;
  if (!user || user.is_anonymous) return { ok: false, status: 401, error: "unauthenticated", message: "Please log in." };
  const allowed = researcherAllowList();
  if (allowed.size === 0) {
    return { ok: false, status: 403, error: "researcher_access_not_configured", message: "Researcher access is not configured on this server (RESEARCHER_USER_IDS is empty), so access is denied." };
  }
  if (!allowed.has(user.id.toLowerCase())) return { ok: false, status: 403, error: "forbidden", message: "Your account is not authorised to view study analytics." };
  return { ok: true, userId: user.id };
}
