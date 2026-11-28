import { ACHIEVEMENTS } from "@/data/demo-achievements";
import { CURRENT_MISSION, LANGUAGES, sourceFile } from "@/data/demo-missions";
import type { AchievementStatus } from "@/types/achievement";
import type { StudySession } from "@/types/session";

export interface ObjectiveStatus {
  id: string;
  label: string;
  optional: boolean;
  done: boolean;
}

export function getObjectiveStatuses(s: StudySession | null): ObjectiveStatus[] {
  const edited = !!s && LANGUAGES.some((l) => { const f = sourceFile(l.id); return s.files[f.path] !== f.content; });
  const done: Record<string, boolean> = {
    understand: !!s?.briefRead,
    examine: !!s && s.openedFiles.length >= 2,
    ai: !!s && s.messages.some((m) => m.role === "participant"),
    fix: edited,
    verify: !!s && s.testRuns.length > 0,
    submit: !!s?.submission,
  };
  return CURRENT_MISSION.objectives.map((o) => ({ id: o.id, label: o.label, optional: !!o.optional, done: !!done[o.id] }));
}

export function requiredProgress(s: StudySession | null): { done: number; total: number; pct: number } {
  const req = getObjectiveStatuses(s).filter((o) => !o.optional);
  const done = req.filter((o) => o.done).length;
  return { done, total: req.length, pct: Math.round((done / req.length) * 100) };
}

export function failedCount(run: { results: { status: string }[] }): number {
  return run.results.filter((r) => r.status === "failed").length;
}

export function computeAchievements(s: StudySession | null): AchievementStatus[] {
  const runs = s?.testRuns ?? [];
  const submitted = !!s?.submission;
  const editedBeforeRun = runs.some((r) => r.codeSnapshot !== sourceFile(r.language).content);
  let repaired = false;
  for (let i = 1; i < runs.length; i++) {
    // Compare only against earlier runs in the same language.
    const prior = runs.slice(0, i).filter((p) => p.language === runs[i].language);
    if (prior.length && failedCount(runs[i]) < Math.min(...prior.map(failedCount))) repaired = true;
  }
  const required = getObjectiveStatuses(s).filter((o) => !o.optional);
  const earned: Record<string, boolean> = {
    "first-mission": submitted,
    "test-explorer": runs.length >= 2,
    "edge-case-explorer": editedBeforeRun,
    "debugging-journey": repaired,
    "mission-completed": submitted,
    "consistent-contributor": required.every((o) => o.done),
  };
  return ACHIEVEMENTS.map((a) => ({ ...a, earned: !!earned[a.id] }));
}

export function computeXp(a: AchievementStatus[]): number {
  return a.filter((x) => x.earned).reduce((sum, x) => sum + x.xp, 0);
}

export const LEVELS = [0, 150, 350, 600, 900];
export function levelFor(xp: number): { level: number; next: number; prev: number } {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) level = i + 1;
  const prev = LEVELS[level - 1] ?? 0;
  const next = LEVELS[level] ?? LEVELS[LEVELS.length - 1];
  return { level, prev, next };
}

export interface ResultsSummary {
  passed: number;
  total: number;
  testRuns: number;
  aiInteractions: number;
  submissions: number;
  elapsedSec: number;
  verifiedOnFinalCode: boolean;
}

export function computeResults(s: StudySession): ResultsSummary {
  const last = s.testRuns[s.testRuns.length - 1];
  const total = CURRENT_MISSION.tests.length;
  const passed = last ? last.results.filter((r) => r.status === "passed").length : 0;
  const lang = s.submission?.language ?? s.language;
  const code = s.submission?.codeSnapshot ?? s.files[sourceFile(lang).path];
  return {
    passed,
    total,
    testRuns: s.testRuns.length,
    aiInteractions: s.messages.filter((m) => m.role === "participant").length,
    submissions: s.submission ? 1 : 0,
    elapsedSec: s.submission?.elapsedSec ?? s.elapsedSec,
    verifiedOnFinalCode: !!last && last.language === lang && last.codeSnapshot === code,
  };
}
