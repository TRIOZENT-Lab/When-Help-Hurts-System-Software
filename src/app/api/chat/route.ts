import { NextResponse } from "next/server";
import { AI_SYSTEM_PROMPT } from "@/data/demo-ai-conversations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OR = "https://openrouter.ai/api/v1";
let modelCache: { at: number; ids: string[] } | null = null;

interface ORModel {
  id: string;
  context_length?: number;
  pricing?: { prompt?: string; completion?: string };
}

/** Discover currently-free models from OpenRouter, preferring coding-oriented ones. */
async function freeModels(): Promise<string[]> {
  if (modelCache && Date.now() - modelCache.at < 10 * 60 * 1000) return modelCache.ids;
  const fallback = ["qwen/qwen3-coder:free", "openai/gpt-oss-20b:free", "meta-llama/llama-3.3-70b-instruct:free", "google/gemma-3-27b-it:free"];
  try {
    const res = await fetch(`${OR}/models`, { signal: AbortSignal.timeout(8000) });
    const json = (await res.json()) as { data?: ORModel[] };
    const free = (json.data ?? [])
      .filter((m) => m.pricing?.prompt === "0" && m.pricing?.completion === "0" && !/(vision|image|audio|embed)/i.test(m.id))
      .sort((a, b) => {
        const ac = /coder|code/i.test(a.id) ? 1 : 0;
        const bc = /coder|code/i.test(b.id) ? 1 : 0;
        return bc - ac || (b.context_length ?? 0) - (a.context_length ?? 0);
      })
      .map((m) => m.id)
      .slice(0, 4);
    const ids = free.length ? free : fallback;
    modelCache = { at: Date.now(), ids };
    return ids;
  } catch {
    return fallback;
  }
}

export async function GET() {
  return NextResponse.json({ live: !!process.env.OPENROUTER_API_KEY });
}

export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return NextResponse.json({ error: "no_key" }, { status: 503 });

  let body: { messages?: { role: string; content: string }[]; files?: Record<string, string> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const code = body.files?.["src/dateUtils.js"] ?? "";
  const convo = (body.messages ?? []).slice(-8).map((m) => ({
    role: m.role === "participant" ? "user" : "assistant",
    content: String(m.content).slice(0, 4000),
  }));
  const messages = [
    { role: "system", content: `${AI_SYSTEM_PROMPT}\n\nCurrent contents of src/dateUtils.js:\n\`\`\`js\n${code.slice(0, 4000)}\n\`\`\`` },
    ...convo,
  ];

  const preferred = (process.env.OPENROUTER_MODELS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const candidates = [...new Set([...preferred, ...(await freeModels()), "openrouter/free"])];

  for (const model of candidates) {
    try {
      const res = await fetch(`${OR}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.OPENROUTER_SITE_URL ?? "http://localhost:3000",
          "X-Title": "AI Developer Quest (prototype)",
        },
        body: JSON.stringify({ model, messages, max_tokens: 700, temperature: 0.4 }),
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { model?: string; choices?: { message?: { content?: string | null } }[] };
      const content = json.choices?.[0]?.message?.content?.trim();
      if (content) return NextResponse.json({ content, model: json.model ?? model });
    } catch {
      /* try next model */
    }
  }
  return NextResponse.json({ error: "unavailable" }, { status: 502 });
}
