import { ServiceError } from "@/services/errors";
import type { CodeExecutionService, ExecutionAvailability } from "@/services/interfaces";
import type { ExecutedTestRun } from "@/types/submission";

export const liveCodeExecutionService: CodeExecutionService = {
  async getAvailability(): Promise<ExecutionAvailability> {
    try {
      const res = await fetch("/api/execute", { cache: "no-store" });
      const data = (await res.json()) as { available?: boolean; provider?: string; reason?: string };
      if (data.available && data.provider) return { available: true, provider: data.provider, simulated: false };
      return { available: false, reason: data.reason ?? "Code execution is not configured for this deployment." };
    } catch {
      return { available: false, reason: "The execution service could not be reached." };
    }
  },

  async runTests({ sessionId, files, language }) {
    let res: Response;
    try {
      res = await fetch("/api/execute", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, files, language }) });
    } catch (e) {
      throw new ServiceError("network", "Could not reach the execution service.", { cause: e });
    }
    const data = (await res.json().catch(() => ({}))) as { run?: ExecutedTestRun; error?: string; message?: string };
    if (res.ok && data.run) return data.run;
    if (res.status === 501 || data.error === "execution_unavailable") {
      throw new ServiceError("execution_unavailable", data.message ?? "Code execution is not configured for this deployment, so tests cannot be run.");
    }
    if (res.status === 401) throw new ServiceError("unauthenticated", "Your login has expired. Please log in again.");
    throw new ServiceError("database", data.message ?? "The tests could not be run or recorded. Please try again.");
  },
};
