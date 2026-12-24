"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shuffle } from "lucide-react";
import { ConsentPanel } from "@/components/shared/ConsentPanel";
import { useQuest } from "@/hooks/use-quest";

const SECTIONS = [
  { title: "About the study", body: "Researchers are studying how people interact with AI coding assistants when generating, debugging, and verifying code. You will complete a short coding mission in a simulated developer workspace." },
  { title: "What you will be asked to do", body: "Read a task, edit starter code in the language of your choice, optionally consult an AI assistant, run tests, and submit a solution. You choose how much, or whether, to use the assistant. There is no need to rush." },
  { title: "Interaction data that may be recorded", body: "In a full study: your edits, prompts to the assistant and its replies, test runs and results, time spent (pausable), and submission. In this prototype nothing is recorded; events stay in your browser tab." },
  { title: "Estimated duration", body: "About 20–30 minutes (placeholder, configurable). You can pause the timer at any time." },
  { title: "Privacy and data use", body: "You are shown under a pseudonym. Real names and contact details are not part of the activity. Data would be used for research analysis and reported in aggregate. When the live AI assistant is enabled, your prompt and the current code are sent to a third-party model provider (OpenRouter and the free model it selects) to generate a reply." },
  { title: "Voluntary participation and withdrawal", body: "Participation is voluntary. You may stop at any point and withdraw without giving a reason or any penalty." },
  { title: "Researcher contact", body: "[Researcher name placeholder] · [researcher email placeholder] · [institution placeholder]" },
];

export function OnboardingContent() {
  const router = useRouter();
  const { hydrated, participant, setConsent, decline, shufflePseudonym } = useQuest();
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    if (hydrated && participant.consent.research) {
      router.replace("/quest");
    }
  }, [hydrated, participant.consent.research, router]);

  if (!hydrated) {
    return <div className="panel mx-auto max-w-lg p-10 text-center">Loading account consent...</div>;
  }

  if (participant.consent.research) {
    return <div className="panel mx-auto max-w-lg p-10 text-center">Consent already saved. Opening your quest...</div>;
  }

  if (declined) {
    return (
      <div className="panel mx-auto max-w-lg p-10 text-center animate-rise">
        <h2 className="text-lg font-semibold">Thank you for considering it</h2>
        <p className="mt-2 text-sm text-fg-muted">No data was collected. You can come back and join whenever you like.</p>
        <button type="button" className="btn-ghost mt-6" onClick={() => router.push("/")}>Back to home</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl animate-rise">
      <p className="eyebrow">Study onboarding</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Before you begin</h1>
      <p className="mt-3 text-fg-muted">Please read how the study works. You decide whether to take part.</p>

      <div className="mt-8 space-y-3">
        {SECTIONS.map((s) => (
          <section key={s.title} className="panel-flat p-5">
            <h2 className="text-sm font-semibold">{s.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{s.body}</p>
          </section>
        ))}
      </div>

      <section className="panel-flat mt-3 flex items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-sm font-semibold">Your pseudonym</h2>
          <p className="mt-1 font-mono text-sm text-brand">{participant.displayName}</p>
        </div>
        <button type="button" className="btn-ghost" onClick={shufflePseudonym}><Shuffle className="h-4 w-4" aria-hidden /> Shuffle</button>
      </section>

      <div className="mt-8">
        <ConsentPanel
          onAccept={async (r, p) => {
            const saved = await setConsent(r, p);
            if (saved) router.push("/quest");
          }}
          onDecline={() => {
            decline();
            setDeclined(true);
          }}
        />
      </div>
    </div>
  );
}
