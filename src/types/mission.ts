export type Difficulty = "Starter" | "Intermediate" | "Advanced";
export type TestCategory = "basic" | "edge" | "validation";
export type LanguageId = "javascript" | "python" | "java" | "cpp";

export interface MissionFile {
  path: string;
  language: LanguageId | "markdown";
  content: string;
  readOnly: boolean;
  description: string;
}

/** The same task expressed in one programming language (same bug, same tests). */
export interface LanguageVariant {
  id: LanguageId;
  label: string;
  /** Path of the single editable source file. */
  sourcePath: string;
  files: MissionFile[];
}

export interface TestCase {
  id: string;
  name: string;
  description: string;
  category: TestCategory;
}

export interface Objective {
  id: string;
  label: string;
  /** Optional objectives never block completion and never affect required progress. */
  optional?: boolean;
}

export interface Mission {
  id: string;
  codename: string;
  title: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  scenario: string;
  objectives: Objective[];
  requirements: string[];
  variants: LanguageVariant[];
  tests: TestCase[];
}
