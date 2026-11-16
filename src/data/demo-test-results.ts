import type { TestResult } from "@/types/submission";
import { CURRENT_MISSION } from "./demo-missions";

/**
 * Pattern-based demo checks. The participant's code is NOT executed.
 * Results are a deterministic function of the source text so behaviour is predictable.
 */
export function simulateTests(source: string): { results: TestResult[]; note?: string } {
  const tests = CURRENT_MISSION.tests;
  const open = (source.match(/[({[]/g) ?? []).length;
  const close = (source.match(/[)}\]]/g) ?? []).length;

  if (open !== close) {
    return {
      note: "Simulated syntax check: unbalanced brackets.",
      results: tests.map((t) => ({ testId: t.id, status: "failed", message: "SyntaxError (simulated): unbalanced brackets" })),
    };
  }
  if (!/function\s+isLeapYear/.test(source) || !/function\s+daysInMonth/.test(source)) {
    return {
      note: "Required exports not found.",
      results: tests.map((t) => ({ testId: t.id, status: "failed", message: "isLeapYear / daysInMonth export missing" })),
    };
  }

  const hasCentury = /%\s*100/.test(source);
  const hasQuad = /%\s*400/.test(source);
  const leapFixed = hasCentury && hasQuad;
  const validates = /throw\s+(new\s+)?RangeError/.test(source);

  const fail = (id: string, message: string): TestResult => ({ testId: id, status: "failed", message });
  const pass = (id: string): TestResult => ({ testId: id, status: "passed" });

  const results: TestResult[] = [
    pass("t1"),
    pass("t2"),
    pass("t3"),
    pass("t4"),
    leapFixed ? pass("t5") : fail("t5", "Expected isLeapYear(1900) to be false, received true"),
    !hasCentury || leapFixed ? pass("t6") : fail("t6", "Expected isLeapYear(2000) to be true, received false"),
    leapFixed ? pass("t7") : fail("t7", "Expected daysInMonth(1900, 2) to be 28, received 29"),
    validates ? pass("t8") : fail("t8", "Expected daysInMonth(2023, 13) to throw RangeError, but it returned 30"),
  ];
  return { results };
}
