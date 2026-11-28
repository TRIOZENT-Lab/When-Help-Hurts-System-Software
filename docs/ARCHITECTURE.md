# Architecture note: moving from mocks to a backend

## Layers
UI components → `useQuest()` store (`src/hooks/use-quest.tsx`) → services (`src/services`) → data.
Components never import mock data directly for behaviour; they call the store, which calls services.

## Service contracts
All contracts live in `src/services/interfaces/index.ts`:
`ParticipantService`, `StudySessionService`, `MissionService`, `AIChatService`, `CodeExecutionService`, `AchievementService`, `LeaderboardService`, `ResearchAnalyticsService`, and `EventRecorder`.
Mock implementations are in `src/services/mocks/index.ts`; `src/services/index.ts` is the single wiring point (the composition root).

## Replacing a mock
1. Write an HTTP implementation of the interface (e.g. `CodeExecutionService.runTests` → `POST /api/sessions/:id/test-runs`).
2. Export it from `src/services/index.ts` in place of the mock. No component changes are needed.

Suggested order: `StudySessionService` + `EventRecorder` (server-side event log), `CodeExecutionService` (sandboxed runner), `LeaderboardService` (server-computed, scoped by mission/version/condition), then `ResearchAnalyticsService` behind real researcher auth.

## Event recording
`useQuest` emits typed `InteractionEvent`s (`session_started`, `ai_prompt_sent`, `tests_run`, ...) through `eventRecorder.record`. The mock is a no-op; a real recorder should batch and POST them with the session id.

## AI chat
`aiChatService` calls `/api/chat`. For production, move model choice, rate limiting, logging and consent-aware prompt handling server-side, and record the model id per reply (already returned).

## Before collecting real data
Add authentication, a stored and versioned consent record (research consent and public-leaderboard opt-in as separate fields), condition assignment, a privacy review of sending prompts to third-party model providers, and replace the pattern-based test simulator with real sandboxed execution.
