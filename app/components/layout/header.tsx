"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  LineChart,
  LogOut,
  Menu,
  Plus,
} from "lucide-react";
import { findNavItemByPath } from "@/app/lib/navigation";
import {
  signOutFromAkshatOs,
  useOsStore,
  useOsUi,
} from "@/app/lib/os-store";
import { daysUntil, formatFullDate, toIsoDate } from "@/app/lib/date-utils";

export default function Header({
  onOpenMobileDrawer,
}: {
  onOpenMobileDrawer: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const navMeta = findNavItemByPath(pathname);
  const { state } = useOsStore();
  const { openQuickAdd } = useOsUi();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutFromAkshatOs();
      setProfileOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const formattedDate = useSyncExternalStore(
    () => () => {},
    () => formatFullDate(new Date()),
    () => ""
  );

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const reminders: Array<{ id: string; text: string; href: string }> = [];
  if (todayIso) {
    const overdueTasks = state.tasks.filter(
      (t) => !t.completed && t.dueDate && t.dueDate < todayIso
    );
    const dueTodayHigh = state.tasks.filter(
      (t) =>
        !t.completed &&
        t.priority === "High" &&
        (!t.dueDate || t.dueDate === todayIso)
    );
    const soonExams = state.exams.filter((e) => {
      const d = daysUntil(e.date, todayIso);
      return d !== null && d >= 0 && d <= 7;
    });

    if (overdueTasks.length > 0) {
      reminders.push({
        id: "overdue",
        text: `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""} need attention.`,
        href: "/tasks",
      });
    }
    if (dueTodayHigh.length > 0) {
      reminders.push({
        id: "high-prio",
        text: `${dueTodayHigh.length} high-priority task${dueTodayHigh.length > 1 ? "s" : ""} pending today.`,
        href: "/tasks",
      });
    }
    for (const exam of soonExams) {
      const d = daysUntil(exam.date, todayIso);
      reminders.push({
        id: `exam-${exam.id}`,
        text: `${exam.subjectName} exam in ${d === 0 ? "today" : `${d}d`}.`,
        href: "/academics",
      });
    }
    for (const examWs of state.examWorkspaces) {
      if (examWs.archived || !examWs.examDate) continue;
      const d = daysUntil(examWs.examDate, todayIso);
      if (d !== null && d >= 0 && d <= 7) {
        reminders.push({
          id: `exam-ws-${examWs.id}`,
          text: `${examWs.name} ${d === 0 ? "is today" : `in ${d}d`}.`,
          href: "/exams",
        });
      }
    }
  }

  return (
    <header className="w-full px-4 pt-4 pb-3 md:px-6 md:pt-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#D4D4CE]/40 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4D4CE]/55 bg-[#FFFFFF]/85 text-[#111111] backdrop-blur-md md:hidden"
          >
            <Menu size={19} />
          </button>

          <div className="rounded-2xl border border-[#D4D4CE]/55 bg-[#FFFFFF]/80 px-4 py-1.5 backdrop-blur-md">
            <p className="text-[15px] font-semibold tracking-wide text-[#111111]">
              AKSHAT OS
            </p>
            <p className="text-xs text-[#5F5F5F]">{navMeta.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#D4D4CE]/55 bg-[#FFFFFF]/75 px-4 py-1.5 text-[#5F5F5F] backdrop-blur-md md:flex">
            <CalendarDays size={15} className="text-[#111111]" />
            <span className="font-mono text-xs tabular-nums">
              {formattedDate || "Today"}
            </span>
          </div>

          <Link
            href="/weekly-review"
            className="hidden items-center gap-1.5 rounded-full border border-[#D4D4CE]/55 bg-[#FFFFFF]/80 px-4 py-1.5 text-xs font-semibold text-[#111111] backdrop-blur-md transition hover:border-[#111111]/40 hover:bg-[#F1F1EE] sm:inline-flex"
          >
            <LineChart size={15} className="text-[#3B76B8]" />
            <span>Weekly Review</span>
          </Link>

          <div className="rainbow-cta">
            <button
              type="button"
              onClick={openQuickAdd}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1.5 text-[13px] font-semibold text-[#FFFFFF] transition hover:-translate-y-px hover:bg-[#2A2A2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <Plus size={16} />
              <span>Add Task</span>
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D4D4CE]/55 bg-[#FFFFFF]/80 text-[#5F5F5F] backdrop-blur-md transition hover:border-[#111111]/40 hover:text-[#111111]"
            >
              <Bell size={18} />
              {reminders.length > 0 && (
                <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#111111]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-[#D4D4CE]/60 bg-[#FFFFFF]/95 p-4 shadow-xl backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#111111]">
                    Accountability Alerts
                  </p>
                  <span className="font-mono text-[11px] text-[#111111]">
                    {reminders.length}
                  </span>
                </div>
                {reminders.length === 0 ? (
                  <p className="text-xs leading-5 text-[#5F5F5F]">
                    No urgent overdue tasks or imminent deadlines right now.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {reminders.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={r.href}
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-xl bg-[#F1F1EE]/80 px-3 py-2 text-xs text-[#111111] transition hover:bg-[#E5E5E0]"
                        >
                          {r.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Account menu"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-full border border-[#D4D4CE]/55 bg-[#FFFFFF]/80 py-1 pr-3 pl-1.5 backdrop-blur-md transition hover:border-[#111111]/40 hover:bg-[#F1F1EE]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E8EFF7] font-display text-xs font-bold text-[#1E3A5F]">
                {(state.settings.name || "M").charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-xs font-semibold text-[#111111] md:inline">
                {state.settings.name || "Account"}
              </span>
              <ChevronDown size={14} className="hidden text-[#5F5F5F] md:inline" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 z-50 mt-2 w-52 rounded-2xl border border-[#D4D4CE]/60 bg-[#FFFFFF]/95 p-2 shadow-xl backdrop-blur-xl">
                <Link
                  href="/goals"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-[#111111] hover:bg-[#F1F1EE]"
                >
                  Goals & Roadmap
                </Link>
                <Link
                  href="/weekly-review"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-[#111111] hover:bg-[#F1F1EE]"
                >
                  Weekly Review
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-[#111111] hover:bg-[#F1F1EE]"
                >
                  Settings & Sync
                </Link>
                <Link
                  href="/login"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-[#111111] hover:bg-[#F1F1EE]"
                >
                  Account & Cloud Sync
                </Link>
                <div className="my-1 border-t border-[#D4D4CE]/50" />
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#991B1B] transition hover:bg-[#FEE2E2]/35 disabled:opacity-60"
                >
                  <LogOut size={14} />
                  <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
