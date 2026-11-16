import { ACHIEVEMENTS } from "@/data/demo-achievements";
import { AI_SYSTEM_PROMPT as _unused, DEMO_FALLBACK_REPLY, DEMO_REPLIES } from "@/data/demo-ai-conversations";
import { CATEGORIES, LEADERBOARD_SCOPE, SPEED_MIN_CORRECTNESS, SYNTHETIC_NAMES } from "@/data/demo-leaderboard";
import { CURRENT_MISSION, MISSIONS } from "@/data/demo-missions";
import { DEMO_PARTICIPANT, DEMO_SESSION_ID } from "@/data/demo-participant";
import { DEMO_RESEARCH } from "@/data/demo-research";
import { simulateTests } from "@/data/demo-test-results";
import type { AchievementService, AIChatService, CodeExecutionService, EventRecorder, LeaderboardService, MissionService, ParticipantService, ResearchAnalyticsService, StudySessionService } from "@/services/interfaces";
import type { CategoryBoard, LeaderboardEntry } from "@/types/leaderboard";
import type { StudySession } from "@/types/session";
import { computeAchievements, failedCount } from "@/utils/progress";
import { makePseudonym, seeded } from "@/utils/format";

void _unused;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

export const participantService: ParticipantService = {
  async createParticipant() {
    return { ...DEMO_PARTICIPANT };
  },
  generatePseudonym() {
    return makePseudonym(Math.floor(Math.random() * 9000) + 1);
  },
};

export const missionService: MissionService = {
  async listMissions() {
    return MISSIONS;
  },
  async getMission(id) {
    return MISSIONS.find((m) => m.id === id);
  },
};

export const studySessionService: StudySessionService = {
  async createSession(missionId) {
    const mission = MISSIONS.find((m) => m.id === missionId) ?? CURRENT_MISSION;
    const files = Object.fromEntries(mission.files.map((f) => [f.path, f.content]));
    const first = mission.files.find((f) => !f.readOnly)!.path;
    return {
      id: DEMO_SESSION_ID,
      missionId: mission.id,
      status: "active",
      elapsedSec: 0,
      files,
      activeFile: first,
      openedFiles: [first],
      briefRead: false,
      messages: [],
      testRuns: [],
      events: [],
      startedAt: new Date().toISOString(),
    };
  },
  async submit(session) {
    await wait(600);
    return {
      id: uid("sub"),
      submittedAt: new Date().toISOString(),
      codeSnapshot: session.files[CURRENT_MISSION.files[0].path],
      elapsedSec: session.elapsedSec,
    };
  },
};

export const demoAIChatService = {
  async reply(prompt: string) {
    await wait(900);
    const hit = DEMO_REPLIES.find((r) => r.match.test(prompt));
    return hit ? hit.reply : DEMO_FALLBACK_REPLY;
  },
};

export const codeExecutionService: CodeExecutionService = {
  async runTests(_missionId, files) {
    const t0 = Date.now();
    await wait(1400);
    const { results, note } = simulateTests(files[CURRENT_MISSION.files[0].path] ?? "");
    return {
      id: uid("run"),
      at: new Date().toISOString(),
      durationMs: 38 + ((Date.now() - t0) % 17),
      results,
      codeSnapshot: files[CURRENT_MISSION.files[0].path] ?? "",
      simulated: true,
      note,
    };
  },
};

export const achievementService: AchievementService = {
  async list() {
    return ACHIEVEMENTS;
  },
  evaluate(session) {
    return computeAchievements(session);
  },
};

function selfScores(s: StudySession | null) {
  if (!s?.submission) return null;
  const last = s.testRuns[s.testRuns.length - 1];
  const total = CURRENT_MISSION.tests.length;
  const passed = last ? last.results.filter((r) => r.status === "passed").length : 0;
  const pct = Math.round((passed / total) * 100);
  let regressions = 0;
  for (let i = 1; i < s.testRuns.length; i++) {
    const prev = new Set(s.testRuns[i - 1].results.filter((r) => r.status === "passed").map((r) => r.testId));
    if (s.testRuns[i].results.some((r) => r.status === "failed" && prev.has(r.testId))) regressions++;
  }
  const code = s.submission.codeSnapshot;
  const verifiedFinal = !!last && last.codeSnapshot === code;
  const verification = Math.min(100, s.testRuns.length * 15 + (verifiedFinal ? 40 : 0) + (s.testRuns.length > 1 ? 15 : 0));
  const quality = Math.min(100, 50 + (/throw\s+(new\s+)?RangeError/.test(code) ? 20 : 0) + (/\/\//.test(code) ? 10 : 0) + (/%\s*400/.test(code) ? 20 : 0));
  return {
    accuracy: pct,
    reliability: Math.max(0, 100 - regressions * 12),
    speed: Math.round((s.submission.elapsedSec / 60) * 10) / 10,
    verification,
    quality,
    pct,
  };
}

function syntheticEntries(catId: string): LeaderboardEntry[] {
  const rnd = seeded(catId.length * 977 + catId.charCodeAt(0));
  const raw = SYNTHETIC_NAMES.map((name) => {
    const base = catId === "speed" ? 6 + rnd() * 22 : 62 + rnd() * 38;
    return { name, score: Math.round(base * 10) / 10 };
  });
  raw.sort((a, b) => (catId === "speed" ? a.score - b.score : b.score - a.score));
  return raw.map((r, i) => ({ rank: i + 1, displayName: r.name, score: r.score }));
}

export const leaderboardService: LeaderboardService = {
  getScope() {
    return LEADERBOARD_SCOPE;
  },
  getBoards(session, optedIn, displayName): CategoryBoard[] {
    const me = selfScores(session);
    return CATEGORIES.map((category) => {
      let entries = syntheticEntries(category.id);
      if (!me) return { category, entries };
      const lowerIsBetter = category.id === "speed";
      const score = me[category.id as keyof typeof me] as number;
      const eligible = category.id !== "speed" || me.pct >= SPEED_MIN_CORRECTNESS;
      const reason = eligible ? undefined : `Speed ranking requires ${SPEED_MIN_CORRECTNESS}% correctness; yours is ${me.pct}%.`;
      let rank = entries.length + 1;
      if (eligible) {
        rank = entries.filter((e) => (lowerIsBetter ? e.score < score : e.score > score)).length + 1;
      }
      if (optedIn && eligible) {
        const withSelf = [...entries, { rank: 0, displayName, score, isSelf: true }];
        withSelf.sort((a, b) => (lowerIsBetter ? a.score - b.score : b.score - a.score));
        entries = withSelf.map((e, i) => ({ ...e, rank: i + 1 }));
      }
      return { category, entries, self: { rank, score, eligible, reason, isPublic: optedIn && eligible } };
    });
  },
};

export const researchAnalyticsService: ResearchAnalyticsService = {
  async getSummary() {
    await wait(300);
    return DEMO_RESEARCH;
  },
};

export const eventRecorder: EventRecorder = {
  record() {
    /* No-op in the prototype. A backend recorder would POST the event here. */
  },
};

export { failedCount };
