import { demoAIChatService } from "@/services/mocks";
import type { AIChatService } from "@/services/interfaces";
import type { ChatMessage } from "@/types/interaction";

export * from "@/services/mocks";

const stamp = () => new Date().toISOString();
const id = () => `msg-${Math.random().toString(36).slice(2, 9)}`;

/**
 * Live-first chat service. Calls the server route, which uses OpenRouter free models.
 * Falls back to deterministic offline replies if no key is set or every model fails.
 */
export const aiChatService: AIChatService = {
  async getStatus() {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      const data = (await res.json()) as { live: boolean };
      return { live: !!data.live };
    } catch {
      return { live: false };
    }
  },
  async send({ history, prompt, files, language }): Promise<ChatMessage> {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history, { role: "participant", content: prompt }].slice(-8).map((m) => ({ role: m.role, content: m.content })),
          files,
          language,
        }),
      });
      const data = (await res.json()) as { content?: string; model?: string; error?: string };
      if (res.ok && data.content) {
        return { id: id(), role: "assistant", content: data.content, timestamp: stamp(), source: "live", model: data.model };
      }
      const reason = data.error === "no_key" ? "No OpenRouter key configured" : "Free models are busy or unavailable";
      return { id: id(), role: "assistant", content: await demoAIChatService.reply(prompt, language), timestamp: stamp(), source: "demo", notice: `${reason}. Showing a deterministic offline demo reply.` };
    } catch {
      return { id: id(), role: "assistant", content: await demoAIChatService.reply(prompt, language), timestamp: stamp(), source: "demo", notice: "Network error. Showing a deterministic offline demo reply." };
    }
  },
};
