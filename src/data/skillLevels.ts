/**
 * How the app adapts to a builder's experience.
 * This is plain data with no screens or network calls, so it works offline and
 * every part of the app reads the same rules.
 */
export type SkillLevel = "beginner" | "intermediate" | "expert";
export type Wording = "easy" | "medium" | "hard";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type HomeAction = "learn" | "build" | "debug";

export interface SkillProfile {
  id: SkillLevel;
  label: string;
  /** One plain sentence shown on the picker. */
  summary: string;
  /** Wording used for AI answers and lessons. */
  wording: Wording;
  /** Which project difficulty to show first. */
  difficultyOrder: Difficulty[];
  /** Which tab a project opens on. */
  startTab: "build" | "code";
  /** Show the optional breadboard picture unless the person turned it off. */
  breadboardByDefault: boolean;
  /** Which lesson track is open first. */
  openTrack: "beginner" | "expert";
  /** Setup questions this level does not need. */
  skipLocation: boolean;
  skipLanguage: boolean;
  /** Order of the three big buttons on the home page. */
  homeOrder: HomeAction[];
  /** Extra instruction sent to the AI so its answers match the level. */
  aiHint: string;
}

export const skillProfiles: Record<SkillLevel, SkillProfile> = {
  beginner: {
    id: "beginner",
    label: "Beginner",
    summary: "New to electronics. Guide me step by step.",
    wording: "easy",
    difficultyOrder: ["beginner", "intermediate", "advanced"],
    startTab: "build",
    breadboardByDefault: true,
    openTrack: "beginner",
    skipLocation: false,
    skipLanguage: false,
    homeOrder: ["learn", "build", "debug"],
    aiHint:
      "The builder is a beginner. Prefer simple projects with few parts. Explain every step, name each pin, and warn about common mistakes such as LED direction, resistor values and 3.3V versus 5V.",
  },
  intermediate: {
    id: "intermediate",
    label: "Intermediate",
    summary: "I have built a few circuits. Skip the very basics.",
    wording: "medium",
    difficultyOrder: ["intermediate", "beginner", "advanced"],
    startTab: "build",
    breadboardByDefault: false,
    openTrack: "beginner",
    skipLocation: true,
    skipLanguage: false,
    homeOrder: ["build", "learn", "debug"],
    aiHint:
      "The builder has built a few circuits. Do not explain what a resistor or breadboard is. Give clear steps with pin numbers and short tips.",
  },
  expert: {
    id: "expert",
    label: "Expert",
    summary: "I build regularly. Be brief and technical.",
    wording: "hard",
    difficultyOrder: ["advanced", "intermediate", "beginner"],
    startTab: "code",
    breadboardByDefault: false,
    openTrack: "expert",
    skipLocation: true,
    skipLanguage: true,
    homeOrder: ["build", "debug", "learn"],
    aiHint:
      "The builder is experienced. Be concise and skip beginner explanations. Prefer non-trivial projects such as several peripherals, interrupts, state machines or low-power design. Give pin numbers, part numbers, electrical limits, and code that only comments what is not obvious.",
  },
};

export const skillLevelList: SkillProfile[] = [skillProfiles.beginner, skillProfiles.intermediate, skillProfiles.expert];

export const isSkillLevel = (value: unknown): value is SkillLevel =>
  value === "beginner" || value === "intermediate" || value === "expert";

/** Put the projects that suit this level first. Does not remove any. */
export const orderByDifficulty = <T extends { difficulty: Difficulty }>(projects: T[], level: SkillLevel | null): T[] => {
  if (!level) return projects;
  const order = skillProfiles[level].difficultyOrder;
  return [...projects].sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty));
};
