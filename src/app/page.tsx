import { ArrowRight, Award, Clock, Code2, Compass, Lock, Swords } from "lucide-react";
import Link from "next/link";
import { MainLayout } from "@/components/layout/MainLayout";
import { DemoBadge } from "@/components/shared/primitives";

const FEATURES = [
  { icon: Compass, title: "AI Coding Quest", body: "Work through a structured, mission-based coding challenge at your own pace.", tone: "text-brand" },
  { icon: Swords, title: "Interactive Coding Arena", body: "An IDE-style workspace with an editor, test console, and an AI assistant you may use if and when you choose.", tone: "text-brand-violet" },
  { icon: Award, title: "Achievements and Leaderboards", body: "Earn badges for taking part and verifying your work. Separate leaderboards, optional and pseudonymous.", tone: "text-brand-cyan" },
];

const STEPS = [
  { n: "01", title: "Read and decide", body: "Review the study information and choose whether to take part." },
  { n: "02", title: "Accept a mission", body: "Open Mission 01 and read the brief and objectives." },
  { n: "03", title: "Work in the arena", body: "Pick JavaScript, Python, Java or C++, edit code, ask the assistant if helpful, and run tests." },
  { n: "04", title: "Verify and submit", body: "Check your work and submit when you are satisfied." },
  { n: "05", title: "Review your summary", body: "See your results, badges, and optional leaderboard standing." },
];

export default function LandingPage() {
  return (
    <MainLayout wide>
      <section className="relative -mx-4 overflow-hidden rounded-3xl border border-line px-6 py-20 text-center sm:mx-0 sm:px-12 sm:py-28">
        <div className="h-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative animate-rise">
          <span className="chip border-brand/30 bg-brand/10 text-brand"><Code2 className="h-3.5 w-3.5" aria-hidden /> Research study · prototype</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            AI Developer <span className="bg-gradient-to-r from-brand via-brand-violet to-brand-cyan bg-clip-text text-transparent">Quest</span>
          </h1>
          <p className="mt-4 text-lg text-fg-muted">Your mission. Your code. Your contribution to AI research.</p>
          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
            Take on a short coding mission in a realistic developer workspace, in the language you prefer. You decide how much to use the AI assistant and how to check its suggestions. Your participation helps researchers understand how people work with AI coding tools.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/onboarding" className="btn-primary px-6 py-3 text-base">Start Your Quest <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <a href="#how-it-works" className="btn-ghost px-6 py-3 text-base">How It Works</a>
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-fg-muted"><Clock className="h-4 w-4" aria-hidden /> Estimated session: about 20–30 minutes <span className="text-fg-faint">(placeholder, configurable later)</span></p>
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-3" aria-label="Features">
        {FEATURES.map(({ icon: Icon, title, body, tone }) => (
          <article key={title} className="panel p-6 transition hover:border-line-strong">
            <Icon className={`h-6 w-6 ${tone}`} aria-hidden />
            <h2 className="mt-4 text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">{body}</p>
          </article>
        ))}
      </section>

      <section id="how-it-works" className="mt-20 scroll-mt-24">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-2 text-2xl font-semibold">A guided path from consent to results</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {STEPS.map((s) => (
            <li key={s.n} className="panel-flat p-4">
              <span className="font-mono text-xs text-brand">{s.n}</span>
              <h3 className="mt-2 text-sm font-semibold">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel mt-16 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Lock className="h-8 w-8 shrink-0 text-brand-cyan" aria-hidden />
        <div>
          <h2 className="font-semibold">Voluntary and privacy-minded</h2>
          <p className="mt-1 text-sm leading-relaxed text-fg-muted">
            Taking part is entirely voluntary and you can stop at any time. You use a pseudonym, not your real name. Appearing on a public leaderboard is a separate, optional choice. This prototype uses demonstration data and does not store real participant information.
          </p>
        </div>
        <DemoBadge className="shrink-0" />
      </section>
    </MainLayout>
  );
}
