"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CURRENT_MISSION, sourceFile } from "@/data/demo-missions";
import { DEMO_PARTICIPANT } from "@/data/demo-participant";
import { aiChatService, codeExecutionService, eventRecorder, participantService, studySessionService } from "@/services";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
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
  setConsent: (research: boolean, publicLeaderboard: boolean) => Promise<boolean>;
  decline: () => Promise<void>;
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

  // Restore demo state and authenticate/register the participant per Supabase user id.
  useEffect(() => {
    let active = true;

    const restoreDemoState = () => {
      try {
        const raw = sessionStorage.getItem(KEY);
        if (raw) {
          const p = JSON.parse(raw) as Persisted;
          setParticipant(p.participant);
          setSession(p.session?.language ? p.session : null);
        } else {
          setParticipant(DEMO_PARTICIPANT);
          setSession(null);
        }
      } catch {
        setParticipant(DEMO_PARTICIPANT);
        setSession(null);
      }
    };

    const restoreUserState = async () => {
      if (!isSupabaseConfigured) {
        restoreDemoState();
        if (active) setHydrated(true);
        return;
      }

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;

      if (!user || user.is_anonymous) {
        restoreDemoState();
        if (active) setHydrated(true);
        return;
      }

      const [{ data: profile }, { data: consentRecord }] = await Promise.all([
        supabase
          .from("participants")
          .select("username, display_name, leaderboard_opt_in")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("consent_records")
          .select("consent_status")
          .eq("participant_id", user.id)
          .order("consented_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (!active) return;

      const researchGranted = consentRecord?.consent_status === "granted";
      const publicLeaderboard = profile?.leaderboard_opt_in ?? false;

      try {
        const raw = sessionStorage.getItem(`${KEY}:${user.id}`);
        if (raw) {
          const saved = JSON.parse(raw) as Persisted;
          setParticipant({
            ...saved.participant,
            id: user.id,
            displayName: profile?.display_name ?? profile?.username ?? saved.participant.displayName,
            consent: { research: researchGranted, publicLeaderboard, decided: researchGranted },
          });
          setSession(saved.session?.language ? saved.session : null);
        } else {
          setParticipant({
            id: user.id,
            displayName: profile?.display_name ?? profile?.username ?? DEMO_PARTICIPANT.displayName,
            consent: { research: researchGranted, publicLeaderboard, decided: researchGranted },
          });
          setSession(null);
        }
      } catch {
        setParticipant({
          id: user.id,
          displayName: profile?.display_name ?? profile?.username ?? DEMO_PARTICIPANT.displayName,
          consent: { research: researchGranted, publicLeaderboard, decided: researchGranted },
        });
        setSession(null);
      }
      setHydrated(true);
    };

    restoreUserState();
    aiChatService.getStatus().then((s) => { if (active) setAiLive(s.live); });

    let unsubscribe: (() => void) | undefined;
    if (isSupabaseConfigured) {
      const supabase = createClient();
      const { data: sub } = supabase.auth.onAuthStateChange(() => setTimeout(restoreUserState, 0));
      unsubscribe = () => sub.subscription.unsubscribe();
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const storageKey = participant.id === DEMO_PARTICIPANT.id ? KEY : `${KEY}:${participant.id}`;
      sessionStorage.setItem(storageKey, JSON.stringify({ participant, session }));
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
      setConsent: async (research, publicLeaderboard) => {
        if (!research) return false;
        if (isSupabaseConfigured) {
          const supabase = createClient();
          const { data: { user } } = await supabase.auth.getUser();
          if (!user || user.is_anonymous) return false;

          const { error: consentError } = await supabase
            .from("consent_records")
            .insert({ participant_id: user.id, consent_version: "v1", consent_status: "granted" });
          if (consentError) return false;

          const { error: profileError } = await supabase
            .from("participants")
            .update({ leaderboard_opt_in: publicLeaderboard })
            .eq("id", user.id);
          if (profileError) return false;
        }
        setParticipant((p) => ({ ...p, consent: { research: true, publicLeaderboard, decided: true } }));
        return true;
      },
      decline: async () => {
        if (isSupabaseConfigured) {
          const supabase = createClient();
          await supabase.rpc("withdraw_consent");
        }
        setParticipant((p) => ({ ...p, consent: { research: false, publicLeaderboard: false, decided: true } }));
      },
      shufflePseudonym: () => setParticipant((p) => ({ ...p, displayName: participantService.generatePseudonym() })),
      setPublicLeaderboard: (v) => {
        if (isSupabaseConfigured) {
          const supabase = createClient();
          void supabase
            .from("participants")
            .update({ leaderboard_opt_in: v })
            .eq("id", ref.current.participant.id);
        }
        setParticipant((p) => ({ ...p, consent: { ...p.consent, publicLeaderboard: v } }));
      },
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
        try {
          if (participant.id !== DEMO_PARTICIPANT.id) {
            sessionStorage.removeItem(`${KEY}:${participant.id}`);
          }
        } catch {
          /* storage unavailable */
        }
        setSession(null);
        setParticipant(DEMO_PARTICIPANT);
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
