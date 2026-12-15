import type { Task } from "./task";

export type GoalPillar =
  | "Career"
  | "Programming"
  | "Competitions"
  | "Personal";

export type GoalPriority = "P0" | "P1" | "P2";

export interface GoalMilestone {
  id: string;
  title: string;
  targetLabel?: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  pillar: GoalPillar;
  priority: GoalPriority;
  horizon: "Long-Term" | "Short-Term";
  description: string;
  deadline: string;
  milestones: GoalMilestone[];
  createdAt: string;
}

export type ProjectStatus = "Planning" | "In Progress" | "Shipped" | "Paused";

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  githubUrl: string;
  notes: string;
  sprint21Day: boolean;
  sprintSlot?: number;
  milestones: ProjectMilestone[];
  createdAt: string;
}

export interface SkillTopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface SkillResource {
  id: string;
  title: string;
  url: string;
  completed: boolean;
}

export interface SkillTrack {
  id: string;
  name: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  hoursLogged: number;
  targetHours: number;
  topics: SkillTopic[];
  resources: SkillResource[];
  notes: string;
  linkedProjectIds: string[];
}

export interface StudySessionLog {
  id: string;
  domain: "coding" | "learning" | "polity" | "exams" | "sih" | "gsoc" | "academics";
  examId?: string;
  topicId?: string;
  title: string;
  hours: number;
  date: string;
  notes?: string;
}

export interface SihPrepItem {
  id: string;
  title: string;
  category: "Problem Statement" | "Architecture" | "Prototype" | "Pitch Deck" | "Research";
  deadline: string;
  notes: string;
  completed: boolean;
}

export interface GsocOrg {
  id: string;
  name: string;
  techStack: string[];
  status: "Exploring" | "Shortlist" | "Active" | "Proposal";
  repoUrl: string;
  prsMerged: number;
  prsOpen: number;
  notes: string;
  milestones: { id: string; title: string; completed: boolean }[];
}

export type ExamTopicStatus = "Pending" | "In Progress" | "Completed";

export interface ExamTopic {
  id: string;
  title: string;
  status: ExamTopicStatus;
  revisionCount: number;
  lastRevisedAt?: string;
  lastStudiedAt?: string;
  targetDate?: string;
  notes: string;
  order: number;
}

export interface ExamChapter {
  id: string;
  title: string;
  order: number;
  topics: ExamTopic[];
}

export interface ExamUnit {
  id: string;
  title: string;
  subjectPaper?: string;
  order: number;
  topics: ExamTopic[];
  chapters?: ExamChapter[];
}

export interface ExamWorkspace {
  id: string;
  name: string;
  category?: string;
  examDate?: string;
  dailyTargetMinutes: number;
  archived: boolean;
  sourceType: "manual" | "pdf";
  sourceFileName?: string;
  createdAt: string;
  updatedAt: string;
  units: ExamUnit[];
}

/** @deprecated Legacy flat Polity topic preserved only for automatic migration into ExamWorkspace. */
export interface PolityTopic {
  id: string;
  title: string;
  module: string;
  status: "Pending" | "In Progress" | "Completed";
  revisionCount: number;
  lastRevisedAt?: string;
  targetDate?: string;
  notes: string;
}

export interface AcademicSubject {
  id: string;
  code: string;
  name: string;
  credits: number;
  attendedClasses: number;
  totalClasses: number;
  internalMarks: number;
  internalMax: number;
  prepPercent: number;
}

export interface AcademicAssignment {
  id: string;
  title: string;
  subjectName: string;
  dueDate: string;
  status: "Pending" | "In Progress" | "Submitted";
  grade?: string;
}

export interface AcademicExam {
  id: string;
  subjectName: string;
  date: string;
  time: string;
  notes?: string;
}

export interface ExerciseSetEntry {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface WorkoutSession {
  id: string;
  date: string;
  splitDay: string;
  durationMin: number;
  exercises: ExerciseSetEntry[];
  notes?: string;
}

export interface BodyMeasurementLog {
  id: string;
  date: string;
  weightKg: number;
  chestCm?: number;
  shouldersCm?: number;
  waistCm?: number;
  armsCm?: number;
  notes?: string;
}

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  muscleGroup: "Back & V-Taper" | "Shoulders" | "Biceps & Arms" | "Chest" | "Legs" | "Core";
  equipment: string;
  cues: string;
}

export interface FitnessProfile {
  heightCm: number;
  startWeightKg: number;
  targetWeightKg: number;
  splitName: string;
  weeklyTargetSessions: number;
  physiqueGoals: string[];
}

export type ExpenseCategory =
  | "Food & Mess"
  | "Gym & Nutrition"
  | "Books & Tech"
  | "Transit & Commute"
  | "Unnecessary / Impulse"
  | "Other";

export type IncomeCategory = "Pocket Money / Allowance" | "Stipend / Freelance" | "Other";

export interface FinanceTransaction {
  id: string;
  type: "expense" | "income";
  title: string;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  date: string;
  unnecessary: boolean;
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  currentAmount: number;
  targetAmount: number;
  deadline?: string;
}

export interface FinanceConfig {
  monthlyBudget: number;
  categoryLimits: Record<string, number>;
}

export interface Habit {
  id: string;
  name: string;
  category: string;
  completedDates: string[];
  bestStreak: number;
  createdAt: string;
}

export interface SleepLog {
  id: string;
  date: string;
  bedTime: string;
  wakeTime: string;
  hours: number;
  quality: 1 | 2 | 3 | 4 | 5;
}

export interface RoutineBlock {
  id: string;
  time: string;
  title: string;
  category: string;
  enabled: boolean;
}

export interface WeeklyReflection {
  weekStart: string;
  wins: string;
  timeWasted: string;
  nextWeekFocus: string;
  rating: number;
  updatedAt: string;
}

export interface UserProfileSettings {
  name: string;
  email: string;
  subtitle: string;
  githubUsername: string;
  sprint21StartDate: string;
  polityDailyTargetMinutes: number;
  dailyExecutionReminder: boolean;
  weeklyDigestReminder: boolean;
  enabledSections?: string[];
  onboardingCompleted?: boolean;
  tourCompleted?: boolean;
}

export interface AkshatOsState {
  version: number;
  tasks: Task[];
  goals: Goal[];
  projects: Project[];
  skills: SkillTrack[];
  studyLogs: StudySessionLog[];
  sihItems: SihPrepItem[];
  gsocOrgs: GsocOrg[];
  examWorkspaces: ExamWorkspace[];
  polityTopics: PolityTopic[];
  subjects: AcademicSubject[];
  assignments: AcademicAssignment[];
  exams: AcademicExam[];
  fitnessProfile: FitnessProfile;
  workouts: WorkoutSession[];
  measurements: BodyMeasurementLog[];
  exerciseLibrary: ExerciseLibraryItem[];
  transactions: FinanceTransaction[];
  savingsGoals: SavingsGoal[];
  financeConfig: FinanceConfig;
  habits: Habit[];
  sleepLogs: SleepLog[];
  routineBlocks: RoutineBlock[];
  reflections: Record<string, WeeklyReflection>;
  settings: UserProfileSettings;
}
