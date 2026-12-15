import type { AkshatOsState } from "@/app/types/os";

export const ALL_SECTION_HREFS = [
  "/",
  "/tasks",
  "/goals",
  "/projects",
  "/learning",
  "/github",
  "/sih",
  "/gsoc",
  "/exams",
  "/academics",
  "/fitness",
  "/finance",
  "/habits",
  "/weekly-review",
  "/settings",
] as const;

/**
 * Neutral, completely empty starting state for any new AKSHAT OS account.
 * No personal goals, fitness baselines, budgets, GitHub handles, or sample metrics.
 */
export function createEmptyOsState(
  today: string = "2026-12-15",
  displayName: string = ""
): AkshatOsState {
  return {
    version: 1,
    tasks: [],
    goals: [],
    projects: [],
    skills: [],
    studyLogs: [],
    sihItems: [],
    gsocOrgs: [],
    examWorkspaces: [],
    polityTopics: [],
    subjects: [],
    assignments: [],
    exams: [],
    fitnessProfile: {
      heightCm: 0,
      startWeightKg: 0,
      targetWeightKg: 0,
      splitName: "",
      weeklyTargetSessions: 0,
      physiqueGoals: [],
    },
    workouts: [],
    measurements: [],
    exerciseLibrary: [],
    transactions: [],
    savingsGoals: [],
    financeConfig: {
      monthlyBudget: 0,
      categoryLimits: {},
    },
    habits: [],
    sleepLogs: [],
    routineBlocks: [],
    reflections: {},
    settings: {
      name: displayName,
      email: "",
      subtitle: "Personal Command Center",
      githubUsername: "",
      sprint21StartDate: today,
      polityDailyTargetMinutes: 30,
      dailyExecutionReminder: true,
      weeklyDigestReminder: true,
      enabledSections: [...ALL_SECTION_HREFS],
      onboardingCompleted: false,
      tourCompleted: false,
    },
  };
}

export const createInitialOsState = createEmptyOsState;
