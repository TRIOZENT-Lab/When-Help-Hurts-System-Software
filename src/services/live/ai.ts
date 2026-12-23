import { ServiceError } from "@/services/errors";
import type { AIChatService } from "@/services/interfaces";
import type { ChatMessage } from "@/types/interaction";

const stamp = () => new Date().toISOString();

interface ChatResponse {
  content?: string;
  model?: string;
  interactionId?: string;
  error?: string;
  message?: string;
}

/**
 * Live chat. The server verifies the session, consent and assigned condition and records the exchange.
 * There is deliberately NO fallback to demo replies here: a failure is reported as an error.
 */
export const liveAIChatService: AIChatService = {
  async getStatus(sessionId) {
    try {
      const url = sessionId ? `/api/chat?sessionId=${encodeURIComponent(sessionId)}` : "/api/chat";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return { live: false, enabled: false };
      const data = (await res.json()) as { live?: boolean; enabled?: boolean };
      return { live: !!data.live, enabled: data.enabled !== false };
    } catch {
      return { live: false, enabled: false };
    }
  },

  async send({ sessionId, prompt, files, language }): Promise<ChatMessage> {
    let res: Response;
    try {
      res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, prompt, files, language }),
      });
    } catch (e) {
      throw new ServiceError("network", "Could not reach the server. Your message was not answered.", { cause: e });
    }
    let data: ChatResponse = {};
    try {
      data = (await res.json()) as ChatResponse;
    } catch {
      /* non-JSON error body */
    }
    if (res.ok && data.content) {
      return { id: `ai-${data.interactionId ?? Math.random().toString(36).slice(2)}-a`, role: "assistant", content: data.content, timestamp: stamp(), source: "live", model: data.model };
    }
    switch (data.error) {
      case "ai_unavailable":
        throw new ServiceError("ai_unavailable", data.message ?? "AI assistance is not available for your assigned study condition.");
      case "consent_required":
        throw new ServiceError("consent_required", "Active research consent is required to use the assistant.");
      case "session_not_active":
        throw new ServiceError("conflict", "The assistant is only available while the session is active.");
      case "no_key":
        throw new ServiceError("ai_unavailable", "The AI provider is not configured on this server, so the assistant cannot answer.");
      case "logging_unavailable":
      case "logging_failed":
        throw new ServiceError("ai_logging_failed", "The assistant is paused because its answers could not be recorded for the study. Please try again later.");
      case "unavailable":
        throw new ServiceError("ai_failed", "The AI models are busy or unavailable right now. No answer was produced. Please try again.");
      default:
        if (res.status === 401) throw new ServiceError("unauthenticated", "Your login has expired. Please log in again.");
        throw new ServiceError("ai_failed", "The assistant could not answer. Please try again.");
    }
  },
};
