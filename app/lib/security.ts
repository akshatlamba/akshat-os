import type { AkshatOsState } from "@/app/types/os";
import { normalizeTaskCategory } from "@/app/types/task";
import { ALL_SECTION_HREFS, createEmptyOsState } from "./seed-data";

export const MAX_OS_STATE_BYTES = 2 * 1024 * 1024; // 2 MB

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Allows only explicit http: / https: external URLs to block javascript:, data:, etc.
 */
export function toSafeExternalUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Constrains post-login redirect paths to a strict same-origin relative path.
 */
export function sanitizeSafeRelativePath(nextParam: string | null | undefined): string {
  if (typeof nextParam !== "string") return "/";
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/";
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasForbiddenKeys(value: unknown, depth = 0): boolean {
  if (depth > 8 || typeof value !== "object" || value === null) return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeys((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function asFiniteNumber(val: unknown, fallback: number, min = 0, max = 1e9): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function asString(val: unknown, fallback = "", maxLen = 5000): string {
  if (typeof val !== "string") return fallback;
  return val.slice(0, maxLen);
}

export function validateAndSanitizeOsState(
  raw: unknown
): { ok: true; state: AkshatOsState } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid state format: expected JSON object." };
  }
  if (hasForbiddenKeys(raw)) {
    return { ok: false, error: "Invalid state keys rejected." };
  }

  let serializedBytes = 0;
  try {
    serializedBytes = new TextEncoder().encode(JSON.stringify(raw)).length;
  } catch {
    return { ok: false, error: "State payload could not be serialized." };
  }

  if (serializedBytes > MAX_OS_STATE_BYTES) {
    return { ok: false, error: "State payload exceeds the 2 MB limit." };
  }

  if (!Array.isArray(raw.tasks)) {
    return { ok: false, error: "Invalid backup or snapshot: tasks array missing." };
  }

  const fallback = createEmptyOsState();
  const parsed = raw as Partial<AkshatOsState>;

  const safeTasks = parsed.tasks!.filter(isPlainObject).map((t) => ({
    ...t,
    id: asString(t.id, crypto.randomUUID(), 120),
    title: asString(t.title, "Untitled task", 500),
    description: asString(t.description, "", 4000),
    category: normalizeTaskCategory(typeof t.category === "string" ? t.category : "Other"),
    priority:
      t.priority === "High" || t.priority === "Medium" || t.priority === "Low"
        ? t.priority
        : "Medium",
    dueDate: asString(t.dueDate, "", 40),
    scope:
      t.scope === "daily" || t.scope === "weekly" || t.scope === "upcoming"
        ? t.scope
        : "daily",
    completed: Boolean(t.completed),
    completedAt: typeof t.completedAt === "string" ? t.completedAt : null,
    createdAt: asString(t.createdAt, new Date().toISOString(), 60),
    goalId: typeof t.goalId === "string" ? t.goalId : undefined,
    projectId: typeof t.projectId === "string" ? t.projectId : undefined,
  }));

  const safeProjects = Array.isArray(parsed.projects)
    ? parsed.projects.filter(isPlainObject).map((p) => ({
        ...p,
        githubUrl: toSafeExternalUrl(p.githubUrl) ?? "",
      }))
    : fallback.projects;

  const safeSkills = Array.isArray(parsed.skills)
    ? parsed.skills.filter(isPlainObject).map((s) => ({
        ...s,
        resources: Array.isArray(s.resources)
          ? s.resources.filter(isPlainObject).map((r) => ({
              ...r,
              url: toSafeExternalUrl(r.url) ?? "",
            }))
          : [],
      }))
    : fallback.skills;

  const safeGsocOrgs = Array.isArray(parsed.gsocOrgs)
    ? parsed.gsocOrgs.filter(isPlainObject).map((o) => ({
        ...o,
        repoUrl: toSafeExternalUrl(o.repoUrl) ?? "",
      }))
    : fallback.gsocOrgs;

  const safeReflections = isPlainObject(parsed.reflections)
    ? (parsed.reflections as AkshatOsState["reflections"])
    : fallback.reflections;

  const sanitized: AkshatOsState = {
    version: typeof parsed.version === "number" ? parsed.version : 1,
    tasks: safeTasks,
    goals: Array.isArray(parsed.goals) ? parsed.goals.filter(isPlainObject) : fallback.goals,
    projects: safeProjects as AkshatOsState["projects"],
    skills: safeSkills as AkshatOsState["skills"],
    studyLogs: Array.isArray(parsed.studyLogs)
      ? parsed.studyLogs.filter(isPlainObject)
      : fallback.studyLogs,
    sihItems: Array.isArray(parsed.sihItems)
      ? parsed.sihItems.filter(isPlainObject)
      : fallback.sihItems,
    gsocOrgs: safeGsocOrgs as AkshatOsState["gsocOrgs"],
    polityTopics: Array.isArray(parsed.polityTopics)
      ? parsed.polityTopics.filter(isPlainObject)
      : fallback.polityTopics,
    subjects: Array.isArray(parsed.subjects)
      ? parsed.subjects.filter(isPlainObject)
      : fallback.subjects,
    assignments: Array.isArray(parsed.assignments)
      ? parsed.assignments.filter(isPlainObject)
      : fallback.assignments,
    exams: Array.isArray(parsed.exams) ? parsed.exams.filter(isPlainObject) : fallback.exams,
    fitnessProfile: {
      ...fallback.fitnessProfile,
      ...(isPlainObject(parsed.fitnessProfile) ? parsed.fitnessProfile : {}),
      targetWeightKg: asFiniteNumber(
        parsed.fitnessProfile?.targetWeightKg,
        fallback.fitnessProfile.targetWeightKg,
        0,
        300
      ),
      startWeightKg: asFiniteNumber(
        parsed.fitnessProfile?.startWeightKg,
        fallback.fitnessProfile.startWeightKg,
        0,
        300
      ),
      heightCm: asFiniteNumber(
        parsed.fitnessProfile?.heightCm,
        fallback.fitnessProfile.heightCm,
        0,
        260
      ),
    },
    workouts: Array.isArray(parsed.workouts)
      ? parsed.workouts.filter(isPlainObject)
      : fallback.workouts,
    measurements: Array.isArray(parsed.measurements)
      ? parsed.measurements.filter(isPlainObject)
      : fallback.measurements,
    exerciseLibrary: Array.isArray(parsed.exerciseLibrary)
      ? parsed.exerciseLibrary.filter(isPlainObject)
      : fallback.exerciseLibrary,
    transactions: Array.isArray(parsed.transactions)
      ? parsed.transactions.filter(isPlainObject)
      : fallback.transactions,
    savingsGoals: Array.isArray(parsed.savingsGoals)
      ? parsed.savingsGoals.filter(isPlainObject)
      : fallback.savingsGoals,
    financeConfig: {
      ...fallback.financeConfig,
      ...(isPlainObject(parsed.financeConfig) ? parsed.financeConfig : {}),
      monthlyBudget: asFiniteNumber(
        parsed.financeConfig?.monthlyBudget,
        fallback.financeConfig.monthlyBudget,
        0,
        1e8
      ),
      categoryLimits: {
        ...fallback.financeConfig.categoryLimits,
        ...(isPlainObject(parsed.financeConfig?.categoryLimits)
          ? parsed.financeConfig.categoryLimits
          : {}),
      },
    },
    habits: Array.isArray(parsed.habits)
      ? parsed.habits.filter(isPlainObject)
      : fallback.habits,
    sleepLogs: Array.isArray(parsed.sleepLogs)
      ? parsed.sleepLogs.filter(isPlainObject)
      : fallback.sleepLogs,
    routineBlocks: Array.isArray(parsed.routineBlocks)
      ? parsed.routineBlocks.filter(isPlainObject)
      : fallback.routineBlocks,
    reflections: safeReflections,
    settings: {
      ...fallback.settings,
      ...(isPlainObject(parsed.settings) ? parsed.settings : {}),
      name: asString(parsed.settings?.name, fallback.settings.name, 100),
      email: asString(parsed.settings?.email, fallback.settings.email, 200),
      subtitle: asString(parsed.settings?.subtitle, fallback.settings.subtitle, 200),
      githubUsername: asString(
        parsed.settings?.githubUsername,
        fallback.settings.githubUsername,
        40
      ),
      enabledSections: Array.isArray(parsed.settings?.enabledSections)
        ? Array.from(
            new Set([
              "/",
              ...parsed.settings.enabledSections.filter(
                (href): href is string =>
                  typeof href === "string" &&
                  (ALL_SECTION_HREFS as readonly string[]).includes(href)
              ),
              "/settings",
            ])
          )
        : [...ALL_SECTION_HREFS],
      onboardingCompleted: Boolean(parsed.settings?.onboardingCompleted),
      tourCompleted: Boolean(parsed.settings?.tourCompleted),
    },
  };

  return { ok: true, state: sanitized };
}
