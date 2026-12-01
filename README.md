# AI Developer Quest
---
System App: https://soft-s.vercel.app/ 
---
> Your mission. Your code. Your contribution to AI research.

A frontend research-platform prototype: landing → consent → quest dashboard → coding arena → results → achievements / leaderboard, plus a researcher dashboard. Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide icons, CodeMirror 6.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No API key is needed. Without one, the AI assistant answers with deterministic offline demo replies.

### Enable live free AI models (OpenRouter)

1. Create a free key at https://openrouter.ai/keys (free models cost $0).
2. `cp .env.example .env.local` and set `OPENROUTER_API_KEY=...`.
3. Restart `npm run dev`.

The server route `src/app/api/chat/route.ts` keeps the key server-side. It discovers currently-free models from OpenRouter's model list (preferring coding models), tries up to four of them plus `openrouter/free`, and falls back to the offline replies if all fail. Optionally pin models with `OPENROUTER_MODELS=qwen/qwen3-coder:free,openai/gpt-oss-20b:free`. The arena badge shows **Live** or **Offline demo mode**, and each reply names its model.

Note: free models may be rate-limited or log prompts at the provider. The consent page says that prompts and current code are sent to a third party when live mode is on.

## What is real and what is simulated

| Area | Status |
|---|---|
| AI assistant | Live OpenRouter free models if a key is set, otherwise deterministic demo replies. One demo reply is intentionally incomplete (omits the 400-year rule) to exercise verification. |
| Test runs | **Simulated.** Pattern-based checks on the source text; code is never executed. Labeled in the UI. |
| Consent, session, progress | Frontend state only (sessionStorage), no consent record is stored. |
| Leaderboard, researcher data | Synthetic, labeled as demonstration data. Your own scores are computed locally from your session. |
| Auth, database, real data collection, condition assignment | Not implemented, as specified. |

## Try the mission

Mission 01 is available in **JavaScript, Python, Java and C++** (same bug, same 8 tests). Pick a language in the arena, then run the tests (5/8 pass). Fix the leap-year rule (100/400) and add the language's idiomatic error for months outside 1-12 (`RangeError`, `ValueError`, `IllegalArgumentException`, `std::invalid_argument`). Re-run (8/8) and submit. Each language keeps its own code; the submission uses the language selected at submit time.

## Scripts

`npm run lint` · `npm run typecheck` · `npm run build`

## Structure

See the layout in `src/`: `app/` routes, `components/`, `services/interfaces` + `services/mocks`, `data/`, `types/`, `hooks/use-quest.tsx` (session store), `utils/`. Backend integration notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
