export type Difficulty = "Starter" | "Intermediate" | "Advanced";
export type TestCategory = "basic" | "edge" | "validation";

export interface MissionFile {
  path: string;
  language: "javascript" | "markdown";
  content: string;
  readOnly: boolean;
  description: string;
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
  files: MissionFile[];
  tests: TestCase[];
}
