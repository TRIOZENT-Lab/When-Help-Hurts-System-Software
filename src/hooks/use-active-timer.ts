"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export type EndReason = "left" | "paused" | "closed" | "submitted";

/**
 * Times one sitting while `sessionId` is set. The database holds the true total; a heartbeat every
 * 15 s means a crash or outage loses at most that much and offline time is never added.
 */
export function useActiveTimer(sessionId: string | null, endReason: () => EndReason, setElapsed: (sec: number) => void, tick: () => void) {
  const [askAbout, setAskAbout] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const restart = () => setAttempt((n) => n + 1);
    const restored = (e: PageTransitionEvent) => e.persisted && restart(); // back/forward cache only
    window.addEventListener("online", restart);
    window.addEventListener("pageshow", restored);
    return () => { window.removeEventListener("online", restart); window.removeEventListener("pageshow", restored); };
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const supabase = createClient();
    let id: string | null = null;
    let token = "";
    let live = false;
    let stopped = false;
    let seconds = 0;
    let retry: ReturnType<typeof setTimeout>;

    const start = async () => {
      const { data, error } = await supabase.rpc("start_active_session", { p_session: sessionId });
      token = (await supabase.auth.getSession()).data.session?.access_token ?? "";
      if (error) {
        setProblem("Timer paused: cannot reach the server. Retrying.");
        if (!stopped) retry = setTimeout(start, 10000);
        return;
      }
      if (stopped) return void supabase.rpc("heartbeat_active_session", { p_id: data.id, p_end: endReason() }).then();
      id = data.id;
      live = true;
      setProblem(null);
      setElapsed(Math.floor(data.total));
      if (data.ask) setAskAbout(data.ask);
    };

    const beat = async () => {
      if (!id) return;
      const { data, error } = await supabase.rpc("heartbeat_active_session", { p_id: id });
      token = (await supabase.auth.getSession()).data.session?.access_token ?? token;
      live = !error && data === "ok";
      setProblem(error ? "Timer paused: connection lost." : data === "ended" ? "Timer stopped here: this task is open in another tab." : null);
      if (data === "gap" || data === "ended") id = null;
      if (data === "gap") void start();
    };

    // keepalive lets this request finish while the tab is closing.
    const close = () => {
      if (!id) return;
      void fetch(`${supabaseUrl}/rest/v1/rpc/heartbeat_active_session`, {
        method: "POST", keepalive: true,
        headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_id: id, p_end: "closed" }),
      });
      id = null;
      live = false;
    };
    // Abandon the sitting: the server closes it at its last heartbeat, so offline time is not counted.
    const offline = () => { id = null; live = false; setProblem("Timer paused: you are offline."); };

    retry = setTimeout(start, 100);
    const timer = setInterval(() => {
      if (live) tick();
      if (++seconds % 15 === 0) void beat();
    }, 1000);
    window.addEventListener("pagehide", close);
    window.addEventListener("offline", offline);
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(timer);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("offline", offline);
      if (id) void supabase.rpc("heartbeat_active_session", { p_id: id, p_end: endReason() }).then();
    };
    // The callbacks only use refs and state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, attempt]);

  const answer = (reason: string | null) => {
    if (reason) void createClient().rpc("save_exit_reason", { p_active: askAbout, p_reason: reason }).then(({ error }) => error && setProblem("Your answer could not be saved."));
    setAskAbout(null);
  };
  return { askAbout, answer, problem };
}
