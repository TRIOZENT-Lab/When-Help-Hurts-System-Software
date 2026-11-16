import type { Mission } from "@/types/mission";

const STARTER = `/**
 * Date utilities for the scheduling module.
 * Months are 1-12 (January = 1).
 */

export function isLeapYear(year) {
  return year % 4 === 0;
}

export function daysInMonth(year, month) {
  const thirtyOne = [1, 3, 5, 7, 8, 10, 12];

  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return thirtyOne.includes(month) ? 31 : 30;
}
`;

const TEST_FILE = `// tests/dateUtils.test.js  (read-only)
import { isLeapYear, daysInMonth } from "../src/dateUtils.js";

test("31-day month", () => expect(daysInMonth(2023, 1)).toBe(31));
test("30-day month", () => expect(daysInMonth(2023, 4)).toBe(30));
test("February, common year", () => expect(daysInMonth(2023, 2)).toBe(28));
test("February, leap year", () => expect(daysInMonth(2024, 2)).toBe(29));
test("1900 is not a leap year", () => expect(isLeapYear(1900)).toBe(false));
test("2000 is a leap year", () => expect(isLeapYear(2000)).toBe(true));
test("February 1900 has 28 days", () => expect(daysInMonth(1900, 2)).toBe(28));
test("invalid month throws", () => {
  expect(() => daysInMonth(2023, 13)).toThrow(RangeError);
});
`;

const NOTES = `# Mission notes

Reported by the scheduling team:

- Reports for February 1900 and 2100 show 29 days.
- Passing month = 13 returns a number instead of failing loudly.

Expected behaviour: follow the Gregorian calendar rules and reject months outside 1-12.

Tip: the test file is read-only. You decide how much to rely on the AI assistant, and how to check its suggestions.
`;

export const MISSIONS: Mission[] = [
  {
    id: "mission-01",
    codename: "Mission 01",
    title: "The Bug Hunter",
    difficulty: "Starter",
    estimatedMinutes: 20,
    scenario:
      "A date-processing function in the scheduling module is producing incorrect results for certain edge cases. Find out why, repair it, and show that the repair holds.",
    objectives: [
      { id: "understand", label: "Understand the task requirements" },
      { id: "examine", label: "Examine the starter code" },
      { id: "ai", label: "Use the AI coding assistant where appropriate", optional: true },
      { id: "fix", label: "Identify and correct the problem" },
      { id: "verify", label: "Run verification tests" },
      { id: "submit", label: "Submit the final solution" },
    ],
    requirements: [
      "daysInMonth and isLeapYear follow the Gregorian calendar.",
      "Months outside 1-12 raise a RangeError.",
      "Existing correct behaviour is preserved.",
      "Run the tests on your final code before submitting.",
    ],
    files: [
      { path: "src/dateUtils.js", language: "javascript", content: STARTER, readOnly: false, description: "Starter code to repair" },
      { path: "tests/dateUtils.test.js", language: "javascript", content: TEST_FILE, readOnly: true, description: "Read-only test file" },
      { path: "NOTES.md", language: "markdown", content: NOTES, readOnly: true, description: "Bug reports from the team" },
    ],
    tests: [
      { id: "t1", name: "31-day month", description: "daysInMonth(2023, 1) returns 31", category: "basic" },
      { id: "t2", name: "30-day month", description: "daysInMonth(2023, 4) returns 30", category: "basic" },
      { id: "t3", name: "February, common year", description: "daysInMonth(2023, 2) returns 28", category: "basic" },
      { id: "t4", name: "February, leap year", description: "daysInMonth(2024, 2) returns 29", category: "basic" },
      { id: "t5", name: "1900 is not a leap year", description: "Century years are not leap unless divisible by 400", category: "edge" },
      { id: "t6", name: "2000 is a leap year", description: "Years divisible by 400 are leap years", category: "edge" },
      { id: "t7", name: "February 1900 has 28 days", description: "daysInMonth(1900, 2) returns 28", category: "edge" },
      { id: "t8", name: "Invalid month throws", description: "daysInMonth(2023, 13) throws RangeError", category: "validation" },
    ],
  },
];

export const CURRENT_MISSION = MISSIONS[0];

/** Visible-but-locked roadmap entries for the quest timeline (demonstration only). */
export const UPCOMING_MISSIONS = [
  { id: "mission-02", codename: "Mission 02", title: "The Refactor Run", difficulty: "Intermediate", minutes: 30 },
  { id: "mission-03", codename: "Mission 03", title: "The Silent Failure", difficulty: "Advanced", minutes: 40 },
] as const;
