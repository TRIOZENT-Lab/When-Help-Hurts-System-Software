import type { EventRecorder } from "@/services/interfaces";
import type { InteractionEvent } from "@/types/interaction";
import { db } from "./shared";

interface QueuedEvent {
  session_id: string;
  event_type: string;
  event_payload: Record<string, unknown>;
}

const FLUSH_MS = 2000;
const MAX_BATCH = 25;
const MAX_QUEUE = 500;

let queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let sending = false;

/** Last error from the recorder, readable by the UI. Never thrown: recording must not break the workspace. */
export let lastEventError: string | null = null;

async function send(): Promise<void> {
  if (sending || queue.length === 0) return;
  sending = true;
  const batch = queue.slice(0, MAX_BATCH);
  queue = queue.slice(batch.length);
  try {
    // participant_id defaults to auth.uid() in the database; the client never supplies it.
    const { error } = await db().from("interaction_events").insert(batch);
    if (error) throw new Error(error.message);
    lastEventError = null;
  } catch (e) {
    lastEventError = e instanceof Error ? e.message : "event recording failed";
    console.error("[events] could not record events:", lastEventError);
    queue = [...batch, ...queue].slice(0, MAX_QUEUE); // keep for the next attempt
  } finally {
    sending = false;
    if (queue.length > 0 && !lastEventError) schedule(0);
    else if (queue.length > 0) schedule(FLUSH_MS * 5);
  }
}

function schedule(ms: number) {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void send();
  }, ms);
}

export const liveEventRecorder: EventRecorder = {
  record(sessionId: string, event: InteractionEvent, payload?: Record<string, unknown>) {
    if (queue.length >= MAX_QUEUE) queue.shift();
    queue.push({
      session_id: sessionId,
      event_type: event.type,
      event_payload: { ...(event.detail ? { detail: event.detail } : {}), clientAt: event.at, ...(payload ?? {}) },
    });
    if (queue.length >= MAX_BATCH) {
      if (timer) { clearTimeout(timer); timer = null; }
      void send();
    } else {
      schedule(FLUSH_MS);
    }
  },
  async flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    while (queue.length > 0 && !sending) {
      const before = queue.length;
      await send();
      if (queue.length >= before) break; // failed; stop instead of looping
    }
  },
};
