export type TaskCategory =
  | "Academics"
  | "Coding"
  | "Fitness"
  | "Personal"
  | "Projects"
  | "Other";

export type LegacyTaskCategory = TaskCategory | "Career" | "DSA";

export type TaskPriority = "High" | "Medium" | "Low";

export type TaskScope = "daily" | "weekly" | "upcoming";

export interface Task {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string;
  scope: TaskScope;
  completed: boolean;
  completedAt?: string | null;
  goalId?: string;
  projectId?: string;
  createdAt: string;
}

export function normalizeTaskCategory(cat: string): TaskCategory {
  if (cat === "Career" || cat === "DSA") return "Coding";
  const valid: TaskCategory[] = [
    "Academics",
    "Coding",
    "Fitness",
    "Personal",
    "Projects",
    "Other",
  ];
  return valid.includes(cat as TaskCategory) ? (cat as TaskCategory) : "Other";
}
