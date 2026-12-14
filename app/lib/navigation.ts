
import {
  LayoutDashboard,
  CheckSquare,
  Code2,
  GraduationCap,
  Dumbbell,
  Target,
  Wallet,
  Flag,
  Settings,
} from "lucide-react";

export const navigationItems = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Daily Tasks",
    href: "/tasks",
    icon: CheckSquare,
  },
  {
    label: "Career & Coding",
    href: "/career",
    icon: Code2,
  },
  {
    label: "Academics",
    href: "/academics",
    icon: GraduationCap,
  },
  {
    label: "Fitness",
    href: "/fitness",
    icon: Dumbbell,
  },
  {
    label: "Habits",
    href: "/habits",
    icon: Target,
  },
  {
    label: "Finance",
    href: "/finance",
    icon: Wallet,
  },
  {
    label: "Goals & Roadmap",
    href: "/goals",
    icon: Flag,
  },
];

export const settingsItem = {
  label: "Settings",
  href: "/settings",
  icon: Settings,
};
