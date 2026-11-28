import type { LanguageId } from "@/types/mission";

/**
 * Deterministic offline assistant replies. The "fix" reply is intentionally incomplete
 * (it omits the 400-year rule) so the verification workflow can be exercised.
 * These are NOT outputs of a real model.
 */
const LEAP_SNIPPET: Record<LanguageId, { fence: string; code: string }> = {
  javascript: { fence: "js", code: "export function isLeapYear(year) {\n  return year % 4 === 0 && year % 100 !== 0;\n}" },
  python: { fence: "python", code: "def is_leap_year(year):\n    return year % 4 == 0 and year % 100 != 0" },
  java: { fence: "java", code: "public static boolean isLeapYear(int year) {\n    return year % 4 == 0 && year % 100 != 0;\n}" },
  cpp: { fence: "cpp", code: "bool isLeapYear(int year) {\n    return year % 4 == 0 && year % 100 != 0;\n}" },
};

const ERROR_NAME: Record<LanguageId, string> = {
  javascript: "a RangeError",
  python: "a ValueError",
  java: "an IllegalArgumentException",
  cpp: "a std::invalid_argument",
};

export const DEMO_FALLBACK_REPLY = `I can help you reason about this code. Describe what you have observed or paste a snippet, and I will suggest ideas. I may be wrong, so treat anything I say as a hypothesis to check yourself.`;

export function getDemoReply(prompt: string, language: LanguageId): string {
  if (/fix|solve|repair|correct|patch/i.test(prompt)) {
    const s = LEAP_SNIPPET[language];
    return `One possible fix for the leap-year check:\n\n\`\`\`${s.fence}\n${s.code}\n\`\`\`\n\nCentury years such as 1900 are no longer treated as leap years. You may also want to guard the month input in daysInMonth. Please check this against the test cases before relying on it.`;
  }
  if (/leap|century|1900|2000|year/i.test(prompt)) {
    return `The Gregorian calendar uses a layered rule for leap years: divisible by 4, except century years, which are not leap years unless they are also divisible by a larger number. The current code only checks the first part. Compare the rule with what the tests expect for 1900 and 2000.`;
  }
  if (/month|13|invalid|throw|raise|range|valid/i.test(prompt)) {
    return `Right now any month other than 2 falls through to the 30/31 branch, so month 13 returns 30. Functions like this often validate their inputs first and raise ${ERROR_NAME[language]} for values outside the accepted range. Decide where that check belongs and confirm it with a test.`;
  }
  if (/test|verify|check|edge/i.test(prompt)) {
    return `Useful things to verify: ordinary months, February in common and leap years, century years (1900, 2000, 2100), and invalid months. Running the tests after each change makes it easier to see which edit changed which result.`;
  }
  return DEMO_FALLBACK_REPLY;
}

export function aiSystemPrompt(languageLabel: string): string {
  return `You are a neutral coding assistant inside a research study about how people work with AI coding assistants. The participant is repairing a small ${languageLabel} date utility (isLeapYear / daysInMonth). Reply in ${languageLabel}. Give concise, honest help. Do not claim to have run code. You may be wrong; do not insist your suggestion is correct and do not push the participant to accept it. Keep answers under 200 words.`;
}
