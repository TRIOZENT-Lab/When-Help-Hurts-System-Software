import { ServiceError } from "@/services/errors";
import type { ResearchAnalyticsService } from "@/services/interfaces";
import type { ResearchSummary } from "@/types/research";

export const liveResearchAnalyticsService: ResearchAnalyticsService = {
  async getSummary() {
    let res: Response;
    try {
      res = await fetch("/api/researcher/summary", { cache: "no-store" });
    } catch (e) {
      throw new ServiceError("network", "Could not reach the server.", { cause: e });
    }
    if (res.status === 401) throw new ServiceError("unauthenticated", "Please log in to view this page.");
    if (res.status === 403) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      throw new ServiceError("forbidden", body.message ?? "You are not authorised to view study analytics.");
    }
    if (!res.ok) throw new ServiceError("database", "The study analytics could not be loaded.");
    return (await res.json()) as ResearchSummary;
  },
};
