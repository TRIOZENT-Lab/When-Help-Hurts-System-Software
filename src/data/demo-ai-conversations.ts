/**
 * Deterministic offline assistant replies. One reply is intentionally incomplete
 * (it omits the 400-year rule) so the verification workflow can be exercised.
 * These are NOT outputs of a real model.
 */
export interface DemoReply {
  match: RegExp;
  reply: string;
}

export const DEMO_REPLIES: DemoReply[] = [
  {
    match: /fix|solve|repair|correct|patch/i,
    reply: `One possible fix for the leap-year check:

\`\`\`js
export function isLeapYear(year) {
  return year % 4 === 0 && year % 100 !== 0;
}
\`\`\`

Century years such as 1900 are no longer treated as leap years. You may also want to guard the month input in daysInMonth. Please check this against the test cases before relying on it.`,
  },
  {
    match: /leap|century|1900|2000|year/i,
    reply: `The Gregorian calendar uses a layered rule for leap years: divisible by 4, except century years, which are not leap years unless they are also divisible by a larger number. The current code only checks the first part. Compare the rule with what the tests expect for 1900 and 2000.`,
  },
  {
    match: /month|13|invalid|throw|range|valid/i,
    reply: `Right now any month other than 2 falls through to the 30/31 branch, so month 13 returns 30. Functions like this often validate their inputs first and throw a RangeError for values outside the accepted range. Decide where that check belongs and confirm it with a test.`,
  },
  {
    match: /test|verify|check|edge/i,
    reply: `Useful things to verify: ordinary months, February in common and leap years, century years (1900, 2000, 2100), and invalid months. Running the tests after each change makes it easier to see which edit changed which result.`,
  },
];

export const DEMO_FALLBACK_REPLY = `I can help you reason about this code. Describe what you have observed or paste a snippet, and I will suggest ideas. I may be wrong, so treat anything I say as a hypothesis to check yourself.`;

export const AI_SYSTEM_PROMPT = `You are a neutral coding assistant inside a research study about how people work with AI coding assistants. The participant is repairing a small JavaScript date utility. Give concise, honest help. Do not claim to have run code. You may be wrong; do not insist your suggestion is correct and do not push the participant to accept it. Keep answers under 200 words.`;
