export type ChatRole = "participant" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  /** "live" = OpenRouter free model, "demo" = deterministic offline response. */
  source?: "live" | "demo";
  model?: string;
  notice?: string;
}

export type InteractionEventType =
  | "session_started"
  | "brief_read"
  | "file_opened"
  | "language_changed"
  | "code_edited"
  | "ai_prompt_sent"
  | "ai_response_received"
  | "tests_run"
  | "session_paused"
  | "session_resumed"
  | "submission_made";

/** Shape a future backend event recorder would ingest. Not persisted anywhere in the prototype. */
export interface InteractionEvent {
  type: InteractionEventType;
  at: string;
  detail?: string;
}
