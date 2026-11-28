"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CURRENT_MISSION, sourceFile } from "@/data/demo-missions";
import { DEMO_PARTICIPANT } from "@/data/demo-participant";
import { aiChatService, codeExecutionService, eventRecorder, participantService, studySessionService } from "@/services";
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
  submit: () => Promise<void>;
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

  // Frontend-only persistence (sessionStorage) so a page reload does not lose the demo run.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as Persisted;
        setParticipant(p.participant);
        // Sessions saved before multi-language support have no language; start fresh.
        setSession(p.session?.language ? p.session : null);
      }
    } catch {
      /* ignore corrupt state */
    }
    setHydrated(true);
    aiChatService.getStatus().then((s) => setAiLive(s.live));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ participant, session }));
    } catch {
      /* storage unavailable */
    }
  }, [participant, session, hydrated]);

  // Timer: counts active (unpaused) time only.
  useEffect(() => {
    const t = setInterval(() => {
      setSession((s) => (s && s.status === "active" ? { ...s, elapsedSec: s.elapsedSec + 1 } : s));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const logEvent = useCallback((s: StudySession, type: InteractionEventType, detail?: string): StudySession => {
    const event: InteractionEvent = { type, at: new Date().toISOString(), detail };
    eventRecorder.record(event);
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
        setParticipant((p) => ({ ...p, consent: { research, publicLeaderboard, decided: true } })),
      decline: () => setParticipant((p) => ({ ...p, consent: { research: false, publicLeaderboard: false, decided: true } })),
      shufflePseudonym: () => setParticipant((p) => ({ ...p, displayName: participantService.generatePseudonym() })),
      setPublicLeaderboard: (v) => setParticipant((p) => ({ ...p, consent: { ...p.consent, publicLeaderboard: v } })),
      startSession: async () => {
        if (ref.current.session && ref.current.session.status !== "submitted") return;
        const s = await studySessionService.createSession(CURRENT_MISSION.id);
        setSession(logEvent(s, "session_started"));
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
        if (!s0 || s0.status === "submitted") return;
        const sub = await studySessionService.submit(s0);
        mutate((s) => logEvent({ ...s, submission: sub, status: "submitted" }, "submission_made"));
      },
      resetDemo: () => {
        setSession(null);
        setParticipant((p) => ({ ...p, consent: { ...p.consent } }));
      },
    }),
    [hydrated, participant, session, aiLoading, testsRunning, aiLive, error, logEvent, mutate],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuest(): QuestContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useQuest must be used inside QuestProvider");
  return v;
}
