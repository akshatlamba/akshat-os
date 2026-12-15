import {
  LayoutDashboard,
  CheckSquare,
  Flag,
  FolderKanban,
  BookOpen,
  GitBranch,
  Trophy,
  Code2,
  Landmark,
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
  group: "core" | "engineering" | "prep" | "life";
}

export const navigationItems: NavItemConfig[] = [
  {
    label: "Overview",
    shortLabel: "Overview",
    href: "/",
    subtitle: "Personal Command Center",
    icon: LayoutDashboard,
    group: "core",
  },
  {
    label: "Daily Tasks",
    shortLabel: "Tasks",
    href: "/tasks",
    subtitle: "Daily Tasks & Execution",
    icon: CheckSquare,
    group: "core",
  },
  {
    label: "Goals",
    shortLabel: "Goals",
    href: "/goals",
    subtitle: "Long-Term Roadmap",
    icon: Flag,
    group: "core",
  },
  {
    label: "Projects",
    shortLabel: "Projects",
    href: "/projects",
    subtitle: "Builds & 21-Day Sprint",
    icon: FolderKanban,
    group: "engineering",
  },
  {
    label: "Learning & Skills",
    shortLabel: "Learning",
    href: "/learning",
    subtitle: "Core CS & Engineering Stack",
    icon: BookOpen,
    group: "engineering",
  },
  {
    label: "GitHub & Contributions",
    shortLabel: "GitHub",
    href: "/github",
    subtitle: "Live Activity & Open Source",
    icon: GitBranch,
    group: "engineering",
  },
  {
    label: "SIH Preparation",
    shortLabel: "SIH",
    href: "/sih",
    subtitle: "Smart India Hackathon Prep",
    icon: Trophy,
    group: "prep",
  },
  {
    label: "GSoC Preparation",
    shortLabel: "GSoC",
    href: "/gsoc",
    subtitle: "Google Summer of Code Prep",
    icon: Code2,
    group: "prep",
  },
  {
    label: "Polity Preparation",
    shortLabel: "Polity",
    href: "/polity",
    subtitle: "Polity Syllabus & Revision",
    icon: Landmark,
    group: "prep",
  },
  {
    label: "Academics",
    shortLabel: "Academics",
    href: "/academics",
    subtitle: "B.Tech CSE · Semester Tracker",
    icon: GraduationCap,
    group: "prep",
  },
  {
    label: "Fitness",
    shortLabel: "Fitness",
    href: "/fitness",
    subtitle: "Physique & Progressive Overload",
    icon: Dumbbell,
    group: "life",
  },
  {
    label: "Finance",
    shortLabel: "Finance",
    href: "/finance",
    subtitle: "Student Budget & Savings (₹)",
    icon: Wallet,
    group: "life",
  },
  {
    label: "Habits & Routine",
    shortLabel: "Habits",
    href: "/habits",
    subtitle: "Consistency, Streaks & Sleep",
    icon: Target,
    group: "life",
  },
  {
    label: "Weekly Review",
    shortLabel: "Review",
    href: "/weekly-review",
    subtitle: "Weekly Audit & Accountability",
    icon: CalendarRange,
    group: "life",
  },
];

export const settingsItem: NavItemConfig = {
  label: "Settings",
  shortLabel: "Settings",
  href: "/settings",
  subtitle: "System Preferences & Auth",
  icon: Settings,
  group: "life",
};

export function findNavItemByPath(pathname: string): NavItemConfig {
  if (pathname === "/settings") return settingsItem;
  const exact = navigationItems.find((item) => item.href === pathname);
  if (exact) return exact;
  const prefix = navigationItems.find(
    (item) => item.href !== "/" && pathname.startsWith(`${item.href}/`)
  );
  return prefix ?? navigationItems[0];
}
