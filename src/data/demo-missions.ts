import type { LanguageId, LanguageVariant, Mission, MissionFile } from "@/types/mission";

const NOTES = `# Mission notes

Reported by the scheduling team:

- Reports for February 1900 and 2100 show 29 days.
- Passing month = 13 returns a number instead of failing loudly.

Expected behaviour: follow the Gregorian calendar rules and reject months outside 1-12.

You can work in any available language. The bug and the tests are the same in all of them.
Tip: test files are read-only. You decide how much to rely on the AI assistant, and how to check its suggestions.
`;

const notesFile: MissionFile = { path: "NOTES.md", language: "markdown", content: NOTES, readOnly: true, description: "Bug reports from the team" };

const JS_SRC = `/**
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

const JS_TEST = `// tests/dateUtils.test.js  (read-only)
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

const PY_SRC = `"""Date utilities for the scheduling module.
Months are 1-12 (January = 1).
"""


def is_leap_year(year):
    return year % 4 == 0


def days_in_month(year, month):
    thirty_one = [1, 3, 5, 7, 8, 10, 12]

    if month == 2:
        return 29 if is_leap_year(year) else 28

    return 31 if month in thirty_one else 30
`;

const PY_TEST = `# tests/test_date_utils.py  (read-only)
import pytest
from date_utils import is_leap_year, days_in_month


def test_31_day_month():
    assert days_in_month(2023, 1) == 31

def test_30_day_month():
    assert days_in_month(2023, 4) == 30

def test_february_common_year():
    assert days_in_month(2023, 2) == 28

def test_february_leap_year():
    assert days_in_month(2024, 2) == 29

def test_1900_is_not_leap():
    assert is_leap_year(1900) is False

def test_2000_is_leap():
    assert is_leap_year(2000) is True

def test_february_1900():
    assert days_in_month(1900, 2) == 28

def test_invalid_month_raises():
    with pytest.raises(ValueError):
        days_in_month(2023, 13)
`;

const JAVA_SRC = `/**
 * Date utilities for the scheduling module.
 * Months are 1-12 (January = 1).
 */
public class DateUtils {

    public static boolean isLeapYear(int year) {
        return year % 4 == 0;
    }

    public static int daysInMonth(int year, int month) {
        int[] thirtyOne = {1, 3, 5, 7, 8, 10, 12};

        if (month == 2) {
            return isLeapYear(year) ? 29 : 28;
        }

        for (int m : thirtyOne) {
            if (m == month) return 31;
        }
        return 30;
    }
}
`;

const JAVA_TEST = `// tests/DateUtilsTest.java  (read-only, JUnit 5)
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class DateUtilsTest {
    @Test void thirtyOneDayMonth()   { assertEquals(31, DateUtils.daysInMonth(2023, 1)); }
    @Test void thirtyDayMonth()      { assertEquals(30, DateUtils.daysInMonth(2023, 4)); }
    @Test void februaryCommonYear()  { assertEquals(28, DateUtils.daysInMonth(2023, 2)); }
    @Test void februaryLeapYear()    { assertEquals(29, DateUtils.daysInMonth(2024, 2)); }
    @Test void year1900NotLeap()     { assertFalse(DateUtils.isLeapYear(1900)); }
    @Test void year2000IsLeap()      { assertTrue(DateUtils.isLeapYear(2000)); }
    @Test void february1900()        { assertEquals(28, DateUtils.daysInMonth(1900, 2)); }
    @Test void invalidMonthThrows() {
        assertThrows(IllegalArgumentException.class, () -> DateUtils.daysInMonth(2023, 13));
    }
}
`;

const CPP_SRC = `// Date utilities for the scheduling module.
// Months are 1-12 (January = 1).
#include <stdexcept>

bool isLeapYear(int year) {
    return year % 4 == 0;
}

int daysInMonth(int year, int month) {
    const int thirtyOne[] = {1, 3, 5, 7, 8, 10, 12};

    if (month == 2) {
        return isLeapYear(year) ? 29 : 28;
    }

    for (int m : thirtyOne) {
        if (m == month) return 31;
    }
    return 30;
}
`;

const CPP_TEST = `// tests/date_utils_test.cpp  (read-only)
#include <cassert>
#include <stdexcept>
#include "../src/date_utils.cpp"

int main() {
    assert(daysInMonth(2023, 1) == 31);
    assert(daysInMonth(2023, 4) == 30);
    assert(daysInMonth(2023, 2) == 28);
    assert(daysInMonth(2024, 2) == 29);
    assert(isLeapYear(1900) == false);
    assert(isLeapYear(2000) == true);
    assert(daysInMonth(1900, 2) == 28);

    bool threw = false;
    try { daysInMonth(2023, 13); } catch (const std::invalid_argument&) { threw = true; }
    assert(threw);
    return 0;
}
`;

function variant(id: LanguageId, label: string, src: string, srcPath: string, test: string, testPath: string): LanguageVariant {
  return {
    id,
    label,
    sourcePath: srcPath,
    files: [
      { path: srcPath, language: id, content: src, readOnly: false, description: "Starter code to repair" },
      { path: testPath, language: id, content: test, readOnly: true, description: "Read-only test file" },
      notesFile,
    ],
  };
}

export const MISSIONS: Mission[] = [
  {
    id: "mission-01",
    codename: "Mission 01",
    title: "The Bug Hunter",
    difficulty: "Starter",
    estimatedMinutes: 20,
    scenario:
      "A date-processing function in the scheduling module is producing incorrect results for certain edge cases. Find out why, repair it, and show that the repair holds. Choose the programming language you are most comfortable with.",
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
      "Months outside 1-12 raise the language's idiomatic error (RangeError, ValueError, IllegalArgumentException or std::invalid_argument).",
      "Existing correct behaviour is preserved.",
      "Run the tests on your final code before submitting.",
    ],
    variants: [
      variant("javascript", "JavaScript", JS_SRC, "src/dateUtils.js", JS_TEST, "tests/dateUtils.test.js"),
      variant("python", "Python", PY_SRC, "src/date_utils.py", PY_TEST, "tests/test_date_utils.py"),
      variant("java", "Java", JAVA_SRC, "src/DateUtils.java", JAVA_TEST, "tests/DateUtilsTest.java"),
      variant("cpp", "C++", CPP_SRC, "src/date_utils.cpp", CPP_TEST, "tests/date_utils_test.cpp"),
    ],
    tests: [
      { id: "t1", name: "31-day month", description: "daysInMonth(2023, 1) returns 31", category: "basic" },
      { id: "t2", name: "30-day month", description: "daysInMonth(2023, 4) returns 30", category: "basic" },
      { id: "t3", name: "February, common year", description: "daysInMonth(2023, 2) returns 28", category: "basic" },
      { id: "t4", name: "February, leap year", description: "daysInMonth(2024, 2) returns 29", category: "basic" },
      { id: "t5", name: "1900 is not a leap year", description: "Century years are not leap unless divisible by 400", category: "edge" },
      { id: "t6", name: "2000 is a leap year", description: "Years divisible by 400 are leap years", category: "edge" },
      { id: "t7", name: "February 1900 has 28 days", description: "daysInMonth(1900, 2) returns 28", category: "edge" },
      { id: "t8", name: "Invalid month raises an error", description: "daysInMonth(2023, 13) raises the language's idiomatic error", category: "validation" },
    ],
  },
];

export const CURRENT_MISSION = MISSIONS[0];
export const DEFAULT_LANGUAGE: LanguageId = "javascript";
export const LANGUAGES = CURRENT_MISSION.variants.map((v) => ({ id: v.id, label: v.label }));

export function getVariant(id: LanguageId): LanguageVariant {
  return CURRENT_MISSION.variants.find((v) => v.id === id) ?? CURRENT_MISSION.variants[0];
}

/** The single editable source file for a language. */
export function sourceFile(id: LanguageId): MissionFile {
  const v = getVariant(id);
  return v.files.find((f) => f.path === v.sourcePath)!;
}

/** Every file across all language variants, de-duplicated by path. */
export function allMissionFiles(): MissionFile[] {
  const map = new Map<string, MissionFile>();
  CURRENT_MISSION.variants.forEach((v) => v.files.forEach((f) => map.set(f.path, f)));
  return [...map.values()];
}

/** Visible-but-locked roadmap entries for the quest timeline (demonstration only). */
export const UPCOMING_MISSIONS = [
  { id: "mission-02", codename: "Mission 02", title: "The Refactor Run", difficulty: "Intermediate", minutes: 30 },
  { id: "mission-03", codename: "Mission 03", title: "The Silent Failure", difficulty: "Advanced", minutes: 40 },
] as const;
