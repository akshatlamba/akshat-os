
export type TaskCategory =
  | "Career"
  | "DSA"
  | "Academics"
  | "Fitness"
  | "Personal"
  | "Other";

export type TaskPriority = "High" | "Medium" | "Low";

export type TaskScope = "daily" | "weekly" | "upcoming";

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string;
  scope: TaskScope;
  completed: boolean;
  createdAt: string;
}
