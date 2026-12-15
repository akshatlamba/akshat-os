import {
  LayoutDashboard,
  CheckSquare,
  Flag,
  FolderKanban,
  BookOpen,
  GitBranch,
  Trophy,
  Code2,
  BookOpenCheck,
  GraduationCap,
  Dumbbell,
  Wallet,
  Target,
  CalendarRange,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItemConfig {
  label: string;
  shortLabel: string;
  href: string;
  subtitle: string;
  icon: LucideIcon;
  group: "workspace" | "growth" | "lifestyle" | "insights";
}

export const navigationItems: NavItemConfig[] = [
  {
    label: "Overview",
    shortLabel: "Overview",
    href: "/",
    subtitle: "Personal Command Center",
    icon: LayoutDashboard,
    group: "workspace",
  },
  {
    label: "Daily Tasks",
    shortLabel: "Tasks",
    href: "/tasks",
    subtitle: "Daily Tasks & Execution",
    icon: CheckSquare,
    group: "workspace",
  },
  {
    label: "Goals",
    shortLabel: "Goals",
    href: "/goals",
    subtitle: "Long-Term Roadmap",
    icon: Flag,
    group: "workspace",
  },
  {
    label: "Projects",
    shortLabel: "Projects",
    href: "/projects",
    subtitle: "Builds & 21-Day Sprint",
    icon: FolderKanban,
    group: "workspace",
  },
  {
    label: "Learning & Skills",
    shortLabel: "Learning",
    href: "/learning",
    subtitle: "Core CS & Engineering Stack",
    icon: BookOpen,
    group: "growth",
  },
  {
    label: "GitHub & Open Source",
    shortLabel: "GitHub",
    href: "/github",
    subtitle: "Live Activity & Open Source",
    icon: GitBranch,
    group: "growth",
  },
  {
    label: "SIH Preparation",
    shortLabel: "SIH",
    href: "/sih",
    subtitle: "Smart India Hackathon Prep",
    icon: Trophy,
    group: "growth",
  },
  {
    label: "GSoC Preparation",
    shortLabel: "GSoC",
    href: "/gsoc",
    subtitle: "Google Summer of Code Prep",
    icon: Code2,
    group: "growth",
  },
  {
    label: "Exam Preparation",
    shortLabel: "Exams",
    href: "/exams",
    subtitle: "Syllabus, Units & Revision",
    icon: BookOpenCheck,
    group: "growth",
  },
  {
    label: "Academics",
    shortLabel: "Academics",
    href: "/academics",
    subtitle: "Semester Tracker · Attendance & Exams",
    icon: GraduationCap,
    group: "growth",
  },
  {
    label: "Fitness",
    shortLabel: "Fitness",
    href: "/fitness",
    subtitle: "Physique & Progressive Overload",
    icon: Dumbbell,
    group: "lifestyle",
  },
  {
    label: "Habits & Routine",
    shortLabel: "Habits",
    href: "/habits",
    subtitle: "Consistency, Streaks & Sleep",
    icon: Target,
    group: "lifestyle",
  },
  {
    label: "Finance",
    shortLabel: "Finance",
    href: "/finance",
    subtitle: "Student Budget & Savings (₹)",
    icon: Wallet,
    group: "lifestyle",
  },
  {
    label: "Weekly Review",
    shortLabel: "Weekly",
    href: "/weekly-review",
    subtitle: "Weekly Audit & Accountability",
    icon: CalendarRange,
    group: "insights",
  },
];

export const settingsItem: NavItemConfig = {
  label: "Settings",
  shortLabel: "Settings",
  href: "/settings",
  subtitle: "System Preferences & Auth",
  icon: Settings,
  group: "insights",
};

export function isSectionEnabled(
  enabledSections: string[] | undefined,
  href: string
): boolean {
  if (href === "/" || href === "/settings") return true;
  if (!enabledSections || enabledSections.length === 0) return true;
  return enabledSections.includes(href);
}

export function findNavItemByPath(pathname: string): NavItemConfig {
  if (pathname === "/settings") return settingsItem;
  const exact = navigationItems.find((item) => item.href === pathname);
  if (exact) return exact;
  const prefix = navigationItems.find(
    (item) => item.href !== "/" && pathname.startsWith(`${item.href}/`)
  );
  return prefix ?? navigationItems[0];
}
