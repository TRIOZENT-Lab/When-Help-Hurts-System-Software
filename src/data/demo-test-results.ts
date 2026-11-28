import type { LanguageId } from "@/types/mission";
import type { TestResult } from "@/types/submission";
import { CURRENT_MISSION } from "./demo-missions";

interface LangCheck {
  leap: RegExp;
  days: RegExp;
  validates: RegExp;
  errName: string;
}

const CHECKS: Record<LanguageId, LangCheck> = {
  javascript: { leap: /function\s+isLeapYear/, days: /function\s+daysInMonth/, validates: /throw\s+(new\s+)?RangeError/, errName: "RangeError" },
  python: { leap: /def\s+is_leap_year/, days: /def\s+days_in_month/, validates: /raise\s+ValueError/, errName: "ValueError" },
  java: { leap: /boolean\s+isLeapYear/, days: /int\s+daysInMonth/, validates: /throw\s+new\s+IllegalArgumentException/, errName: "IllegalArgumentException" },
  cpp: { leap: /bool\s+isLeapYear/, days: /int\s+daysInMonth/, validates: /throw\s+std::(invalid_argument|out_of_range|domain_error)/, errName: "std::invalid_argument" },
};

export function analyzeSource(language: LanguageId, source: string) {
  const c = CHECKS[language];
  const open = (source.match(/[({[]/g) ?? []).length;
  const close = (source.match(/[)}\]]/g) ?? []).length;
  const hasCentury = /%\s*100/.test(source);
  const hasQuad = /%\s*400/.test(source);
  return {
    balanced: open === close,
    hasFns: c.leap.test(source) && c.days.test(source),
    hasCentury,
    hasQuad,
    leapFixed: hasCentury && hasQuad,
    validates: c.validates.test(source),
    errName: c.errName,
  };
}

/**
 * Pattern-based demo checks. The participant's code is NOT compiled or executed.
 * Results are a deterministic function of the source text so behaviour is predictable.
 */
export function simulateTests(language: LanguageId, source: string): { results: TestResult[]; note?: string } {
  const tests = CURRENT_MISSION.tests;
  const a = analyzeSource(language, source);
  const allFail = (message: string, note: string) => ({ note, results: tests.map((t): TestResult => ({ testId: t.id, status: "failed", message })) });

  if (!a.balanced) return allFail("Syntax error (simulated): unbalanced brackets", "Simulated syntax check: unbalanced brackets.");
  if (!a.hasFns) return allFail("Required functions are missing or renamed", "Required isLeapYear / daysInMonth functions not found.");

  const fail = (id: string, message: string): TestResult => ({ testId: id, status: "failed", message });
  const pass = (id: string): TestResult => ({ testId: id, status: "passed" });

  return {
    results: [
      pass("t1"),
      pass("t2"),
      pass("t3"),
      pass("t4"),
      a.leapFixed ? pass("t5") : fail("t5", "Expected isLeapYear(1900) to be false, got true"),
      !a.hasCentury || a.leapFixed ? pass("t6") : fail("t6", "Expected isLeapYear(2000) to be true, got false"),
      a.leapFixed ? pass("t7") : fail("t7", "Expected daysInMonth(1900, 2) to be 28, got 29"),
      a.validates ? pass("t8") : fail("t8", `Expected daysInMonth(2023, 13) to raise ${a.errName}, but it returned 30`),
    ],
  };
}
