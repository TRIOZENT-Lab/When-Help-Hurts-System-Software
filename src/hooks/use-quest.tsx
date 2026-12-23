"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ExitReasonDialog } from "@/components/shared/ExitReasonDialog";
import { CURRENT_MISSION, sourceFile } from "@/data/demo-missions";
import { useActiveTimer } from "@/hooks/use-active-timer";
import { backup, createRemoteSession, loadProgress, saveConsent, saveProfile, submitRemote, syncSession, type Snapshot } from "@/lib/progress-store";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEMO_PARTICIPANT } from "@/data/demo-participant";
import { aiChatService, codeExecutionService, participantService, studySessionService } from "@/services";
import type { InteractionEvent, InteractionEventType } from "@/types/interaction";
import type { LanguageId } from "@/types/mission";
import type { Participant } from "@/types/participant";
import type { StudySession } from "@/types/session";

interface Persisted {
  participant: Participant;
  session: StudySession | null;
}

interface QuestContextValue {
  hydrated: boolean;
  participant: Participant;
  session: StudySession | null;
  aiLoading: boolean;
  testsRunning: boolean;
  aiLive: boolean | null;
  error: string | null;
  setConsent: (research: boolean, publicLeaderboard: boolean) => void;
  decline: () => void;
  shufflePseudonym: () => void;
  setPublicLeaderboard: (v: boolean) => void;
  startSession: () => Promise<void>;
  openFile: (path: string) => void;
  setLanguage: (language: LanguageId) => void;
  editCode: (path: string, content: string) => void;
  markBriefRead: () => void;
  sendPrompt: (text: string) => Promise<void>;
  runTests: () => Promise<void>;
  togglePause: () => void;
  submit: () => Promise<boolean>;
  resetDemo: () => void;
}

const Ctx = createContext<QuestContextValue | null>(null);
const KEY = "aidq-prototype-v1";
const uid = () => `m-${Math.random().toString(36).slice(2, 9)}`;

export function QuestProvider({ children }: { children: ReactNode }) {
  const [participant, setParticipant] = useState<Participant>(DEMO_PARTICIPANT);
  const [session, setSession] = useState<StudySession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [testsRunning, setTestsRunning] = useState(false);
  const [aiLive, setAiLive] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<Persisted>({ participant, session });
  ref.current = { participant, session };

  const [userId, setUserId] = useState<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const synced = useRef({ id: "", events: 0, runs: 0, messages: 0 });
  const creating = useRef(false);
  const submitting = useRef(false);
  const [retry, setRetry] = useState(0);

  const snapshot = (s: StudySession): Snapshot => {
    if (synced.current.id !== s.id) synced.current = { id: s.id, ...((s as Snapshot).synced ?? { events: 0, runs: 0, messages: 0 }) };
    const { events, runs, messages } = synced.current;
    return { ...s, synced: { events, runs, messages } };
  };
  /** Database writes run one at a time so older state never overwrites newer. */
  const enqueue = (job: () => Promise<unknown>) => {
    const next = queue.current.then(job);
    queue.current = next.catch(() => setError("Not saved to the server yet. Check your connection; we will retry."));
    return next;
  };

  useEffect(() => {
    aiChatService.getStatus().then((s) => setAiLive(s.live));
    if (!isSupabaseConfigured) {
      try {
        const p = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Persisted | null;
        if (p) { setParticipant(p.participant); setSession(p.session); }
      } catch { /* ignore corrupt state */ }
      setHydrated(true);
      return;
    }
    let current: string | null | undefined;
    const load = async (id: string | null) => {
      if (id === current) return;
      current = id;
      setHydrated(false);
      setUserId(null);
      setSession(null);
      const base = { ...DEMO_PARTICIPANT, displayName: participantService.generatePseudonym() };
      setParticipant(base);
      if (id) {
        try {
          const saved = await loadProgress(id, base);
          setParticipant(saved.participant);
          setSession(saved.session);
          setUserId(id);
        } catch {
          setError("Your saved progress could not be loaded. Please reload the page.");
        }
      }
      setHydrated(true);
    };
    const { data } = createClient().auth.onAuthStateChange((_e, auth) => {
      const user = auth?.user;
      setTimeout(() => void load(user && !user.is_anonymous ? user.id : null), 0);
    });
    const again = () => setRetry((n) => n + 1);
    window.addEventListener("online", again);
    const timer = setInterval(again, 30000);
    return () => { data.subscription.unsubscribe(); window.removeEventListener("online", again); clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ participant, session })); } catch { /* storage unavailable */ }
  }, [participant, session, hydrated]);

  // Save shortly after any change (not on every timer tick), and retry periodically.
  const saveKey = session ? JSON.stringify({ ...session, elapsedSec: 0 }) : "";
  useEffect(() => {
    const s = ref.current.session;
    if (!userId || !s || submitting.current) return;
    backup(userId, snapshot(s), s.status !== "submitted");
    const t = setTimeout(() => {
      void enqueue(async () => {
        const latest = ref.current.session;
        if (!latest || submitting.current) return;
        const snap = snapshot(latest);
        await syncSession(snap, synced.current);
        const unchanged = ref.current.session === latest;
        backup(userId, snapshot(latest), !unchanged);
        setError(null);
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveKey, userId, retry]);

  const onArena = !!usePathname()?.startsWith("/arena");
  const running = onArena && session?.status === "active";
  const tick = () => setSession((s) => (s && s.status === "active" ? { ...s, elapsedSec: s.elapsedSec + 1 } : s));
  const timer = useActiveTimer(
    userId && running ? session!.id : null,
    () => (ref.current.session?.status === "paused" ? "paused" : ref.current.session?.status === "submitted" || submitting.current ? "submitted" : "left"),
    (elapsedSec) => setSession((s) => (s ? { ...s, elapsedSec } : s)),
    tick,
  );

  // Offline demo mode (no Supabase): local timer only.
  useEffect(() => {
    if (isSupabaseConfigured || !running) return;
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [running]);

  const updateParticipant = (change: (p: Participant) => Participant, save: typeof saveProfile) => {
    const next = change(ref.current.participant);
    ref.current.participant = next;
    setParticipant(next);
    if (userId) void enqueue(() => save(userId, next)).catch(() => {});
  };

  const logEvent = useCallback((s: StudySession, type: InteractionEventType, detail?: string): StudySession => {
    const event: InteractionEvent = { type, at: new Date().toISOString(), detail };
    return { ...s, events: [...s.events, event] };
  }, []);

  const mutate = useCallback((fn: (s: StudySession) => StudySession) => setSession((s) => (s ? fn(s) : s)), []);

  const value = useMemo<QuestContextValue>(
    () => ({
      hydrated,
      participant,
      session,
      aiLoading,
      testsRunning,
      aiLive,
      error,
      setConsent: (research, publicLeaderboard) =>
        updateParticipant((p) => ({ ...p, consent: { research, publicLeaderboard, decided: true } }), saveConsent),
      decline: () => updateParticipant((p) => ({ ...p, consent: { research: false, publicLeaderboard: false, decided: true } }), saveConsent),
      // Saved with the consent; saved immediately if consent already exists.
      shufflePseudonym: () =>
        updateParticipant((p) => ({ ...p, displayName: participantService.generatePseudonym() }), async (id, p) => { if (p.consent.research) await saveProfile(id, p); }),
      setPublicLeaderboard: (v) => updateParticipant((p) => ({ ...p, consent: { ...p.consent, publicLeaderboard: v } }), saveProfile),
      startSession: async () => {
        if (creating.current || (ref.current.session && ref.current.session.status !== "submitted")) return;
        if (isSupabaseConfigured && !userId) return;
        creating.current = true;
        try {
          await queue.current; // consent must be stored first
          const s = userId ? await createRemoteSession() : await studySessionService.createSession(CURRENT_MISSION.id);
          setSession(logEvent(s, "session_started"));
        } catch {
          setError("The session could not be started. Please reload and try again.");
        } finally {
          creating.current = false;
        }
      },
      openFile: (path) =>
        mutate((s) =>
          logEvent({ ...s, activeFile: path, openedFiles: s.openedFiles.includes(path) ? s.openedFiles : [...s.openedFiles, path] }, "file_opened", path),
        ),
      setLanguage: (language) =>
        mutate((s) =>
          s.status === "submitted" || s.language === language
            ? s
            : logEvent({ ...s, language, activeFile: sourceFile(language).path }, "language_changed", language),
        ),
      editCode: (path, content) => mutate((s) => ({ ...s, files: { ...s.files, [path]: content } })),
      markBriefRead: () => mutate((s) => (s.briefRead ? s : logEvent({ ...s, briefRead: true }, "brief_read"))),
      sendPrompt: async (text) => {
        const s0 = ref.current.session;
        if (!s0 || !text.trim() || s0.status === "submitted") return;
        const mine = { id: uid(), role: "participant" as const, content: text.trim(), timestamp: new Date().toISOString() };
        mutate((s) => logEvent({ ...s, messages: [...s.messages, mine] }, "ai_prompt_sent"));
        setAiLoading(true);
        const reply = await aiChatService.send({ history: s0.messages, prompt: text.trim(), files: s0.files, language: s0.language });
        mutate((s) => logEvent({ ...s, messages: [...s.messages, reply] }, "ai_response_received", reply.source));
        setAiLoading(false);
      },
      runTests: async () => {
        const s0 = ref.current.session;
        if (!s0 || s0.status === "submitted") return;
        setTestsRunning(true);
        setError(null);
        try {
          const run = await codeExecutionService.runTests(s0.missionId, ref.current.session?.files ?? s0.files, ref.current.session?.language ?? s0.language);
          mutate((s) => logEvent({ ...s, testRuns: [...s.testRuns, run] }, "tests_run"));
        } catch {
          setError("The simulated test runner failed to start. Please try again.");
        } finally {
          setTestsRunning(false);
        }
      },
      togglePause: () =>
        mutate((s) =>
          s.status === "submitted"
            ? s
            : s.status === "paused"
              ? logEvent({ ...s, status: "active" }, "session_resumed")
              : logEvent({ ...s, status: "paused" }, "session_paused"),
        ),
      submit: async () => {
        const s0 = ref.current.session;
        if (!s0 || s0.status === "submitted") return false;
        const sub = await studySessionService.submit(s0);
        const done = logEvent({ ...(ref.current.session ?? s0), submission: sub }, "submission_made");
        if (userId) {
          submitting.current = true;
          try {
            await enqueue(async () => {
              await syncSession(snapshot({ ...done, submission: undefined, status: s0.status }), synced.current);
              await submitRemote(snapshot(done));
            });
          } catch {
            submitting.current = false;
            setSession((s) => (s ? { ...s, events: done.events } : s));
            setError("Submission failed. Your work is kept; please try again.");
            return false;
          }
        }
        setSession({ ...done, status: "submitted" });
        submitting.current = false;
        return true;
      },
      resetDemo: () => {
        setSession(null);
        setParticipant((p) => ({ ...p, consent: { ...p.consent } }));
      },
    }),
    [hydrated, participant, session, userId, aiLoading, testsRunning, aiLive, error, logEvent, mutate],
  );

  const notice = timer.problem ?? error;
  return (
    <Ctx.Provider value={value}>
      {children}
      {timer.askAbout && onArena && <ExitReasonDialog onAnswer={timer.answer} />}
      {notice && <p role="alert" className="panel fixed bottom-4 left-1/2 z-50 -translate-x-1/2 px-4 py-2 text-sm text-warn">{notice}</p>}
    </Ctx.Provider>
  );
}

export function useQuest(): QuestContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useQuest must be used inside QuestProvider");
  return v;
}
