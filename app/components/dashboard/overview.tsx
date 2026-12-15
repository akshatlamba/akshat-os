"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Dumbbell,
  Flame,
  FolderKanban,
  GitBranch,
  Plus,
  Target,
  Trophy,
  Wallet,
} from "lucide-react";
import { useOsStore, useOsUi } from "@/app/lib/os-store";
import { isSectionEnabled } from "@/app/lib/navigation";
import {
  computeHabitStreak,
  daysUntil,
  formatFullDate,
  formatInr,
  formatShortDate,
  getGreeting,
  getWeekDays,
  getWeekStartIso,
  toIsoDate,
} from "@/app/lib/date-utils";
import { ProgressBar, StatTile } from "../ui/glass-primitives";

interface GitHubSummary {
  configured: boolean;
  username: string;
  publicRepos?: number | null;
  recentCommits?: number;
  totalContributions?: number | null;
  recentEventsCount?: number;
  error?: string;
}

export default function Overview() {
  const { state, isLoaded, toggleTask } = useOsStore();
  const { openQuickAdd } = useOsUi();
  const [githubSummary, setGithubSummary] = useState<GitHubSummary | null>(null);

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const greeting = useSyncExternalStore(
    () => () => {},
    () => getGreeting(new Date()),
    () => "Welcome back"
  );

  const fullDate = useSyncExternalStore(
    () => () => {},
    () => formatFullDate(new Date()),
    () => ""
  );

  useEffect(() => {
    const username = state.settings.githubUsername?.trim();
    if (!isLoaded || !username) {
      return;
    }
    let active = true;
    fetch(`/api/github?username=${encodeURIComponent(username)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active || !data) return;
        if (!res.ok || data.error) {
          setGithubSummary({
            configured: true,
            username,
            error: res.status === 403 ? "Rate-limited" : "Unavailable",
          });
          return;
        }
        setGithubSummary({
          configured: true,
          username,
          publicRepos: data.profile?.publicRepos ?? null,
          recentCommits: data.stats?.recentCommits ?? 0,
          totalContributions: data.stats?.totalContributions ?? null,
          recentEventsCount: data.stats?.recentEvents ?? 0,
        });
      })
      .catch(() => {
        if (active) {
          setGithubSummary({
            configured: true,
            username,
            error: "Unavailable",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isLoaded, state.settings.githubUsername]);

  const dailyTasks = state.tasks.filter((t) => t.scope === "daily");
  const dailyDone = dailyTasks.filter((t) => t.completed).length;
  const dailyTotal = dailyTasks.length;
  const dailyPct = dailyTotal ? Math.round((dailyDone / dailyTotal) * 100) : 0;

  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const remainingTasks = totalTasks - completedTasks;
  const overallPct = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const todaysPriorities = state.tasks
    .filter((t) => !t.completed && (t.scope === "daily" || t.priority === "High"))
    .slice(0, 6);

  const activeProjects = state.projects.filter(
    (p) => p.status === "In Progress" || p.status === "Planning"
  );
  const sprint21Done = state.projects.filter(
    (p) => p.sprint21Day && p.status === "Shipped"
  ).length;

  const totalLearningHours = state.skills.reduce(
    (sum, s) => sum + s.hoursLogged,
    0
  );
  const completedTopics = state.skills.reduce(
    (sum, s) => sum + s.topics.filter((t) => t.completed).length,
    0
  );
  const totalTopics = state.skills.reduce((sum, s) => sum + s.topics.length, 0);
  const learningPct = totalTopics
    ? Math.round((completedTopics / totalTopics) * 100)
    : 0;

  const habitsTodayDone = todayIso
    ? state.habits.filter((h) => h.completedDates.includes(todayIso)).length
    : 0;
  const habitsConsistencyToday = state.habits.length
    ? Math.round((habitsTodayDone / state.habits.length) * 100)
    : 0;

  const weekDays = todayIso
    ? getWeekDays(getWeekStartIso(new Date(`${todayIso}T00:00:00`)))
    : [];
  const weeklyHabitChecks = weekDays.reduce(
    (sum, d) =>
      sum + state.habits.filter((h) => h.completedDates.includes(d)).length,
    0
  );
  const weeklyHabitPossible = weekDays.length * state.habits.length;
  const weeklyConsistencyPct = weeklyHabitPossible
    ? Math.round((weeklyHabitChecks / weeklyHabitPossible) * 100)
    : 0;

  const latestMeasurement =
    state.measurements[0] ?? { weightKg: state.fitnessProfile.startWeightKg };
  const workoutsThisWeek = weekDays.length
    ? state.workouts.filter((w) => weekDays.includes(w.date)).length
    : 0;

  const currentMonthPrefix = todayIso ? todayIso.slice(0, 7) : "";
  const monthlySpent = state.transactions
    .filter(
      (t) =>
        t.type === "expense" &&
        (!currentMonthPrefix || t.date.startsWith(currentMonthPrefix))
    )
    .reduce((sum, t) => sum + t.amount, 0);

  // Upcoming deadlines from tasks, projects, goals, exams
  const upcomingDeadlines = [
    ...state.tasks
      .filter((t) => !t.completed && t.dueDate)
      .map((t) => ({
        id: `task-${t.id}`,
        title: t.title,
        kind: "Task",
        date: t.dueDate,
        href: "/tasks",
      })),
    ...state.projects
      .filter((p) => p.status !== "Shipped" && p.deadline)
      .map((p) => ({
        id: `proj-${p.id}`,
        title: p.name,
        kind: "Project",
        date: p.deadline,
        href: "/projects",
      })),
    ...state.goals
      .filter((g) => g.deadline)
      .map((g) => ({
        id: `goal-${g.id}`,
        title: g.title,
        kind: "Goal",
        date: g.deadline,
        href: "/goals",
      })),
    ...state.exams.map((e) => ({
      id: `exam-${e.id}`,
      title: `${e.subjectName} Exam`,
      kind: "Exam",
      date: e.date,
      href: "/academics",
    })),
    ...state.examWorkspaces
      .filter((w) => !w.archived && w.examDate)
      .map((w) => ({
        id: `exam-ws-${w.id}`,
        title: w.name,
        kind: "Exam Prep",
        date: w.examDate as string,
        href: "/exams",
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const topStreak = todayIso
    ? state.habits.reduce(
        (max, h) => Math.max(max, computeHabitStreak(h.completedDates, todayIso)),
        0
      )
    : 0;

  const enabledSections = state.settings.enabledSections;
  const prepTrackLinks = [
    { href: "/sih", label: "SIH", icon: Trophy, tone: "text-[#B45309]" },
    { href: "/gsoc", label: "GSoC", icon: Target, tone: "text-[#111111]" },
    { href: "/exams", label: "Exam Prep", icon: BookOpenCheck, tone: "text-[#3B76B8]" },
  ].filter((track) => isSectionEnabled(enabledSections, track.href));

  return (
    <div className="animate-enter pb-10">
      {/* Editorial Hero */}
      <section className="glass-card mb-8 flex flex-col gap-4 p-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.22em] text-[#111111]">
            {fullDate || "Command Center"} · {greeting}
            {state.settings.name?.trim() ? `, ${state.settings.name.trim()}` : ""}
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#111111] md:text-5xl">
            <span className="text-[#9A9A9A]">Build your </span>best self.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5F5F5F]">
            No fake productivity. Every metric below is calculated strictly from
            your recorded tasks, goals, workouts, skills, finances, and GitHub activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/weekly-review"
            className="rounded-full border border-[#D4D4CE]/60 bg-[#F1F1EE]/80 px-4 py-2 text-xs font-semibold text-[#111111] transition hover:bg-[#E5E5E0]"
          >
            Weekly Performance: {weeklyConsistencyPct}%
          </Link>
          <div className="rainbow-cta">
            <button
              type="button"
              onClick={openQuickAdd}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF] transition hover:-translate-y-px hover:bg-[#2A2A2A]"
            >
              <Plus size={15} />
              New Commitment
            </button>
          </div>
        </div>
      </section>

      {/* Core Live Metrics */}
      <section className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile
          label="Daily Execution"
          value={isLoaded ? `${dailyPct}%` : "--"}
          sublabel={`${dailyDone}/${dailyTotal} daily · ${remainingTasks} total left (${overallPct}%)`}
          tone="primary"
          icon={<CheckCircle2 size={18} />}
        />
        <StatTile
          label="Active Projects"
          value={activeProjects.length}
          sublabel={`${sprint21Done}/10 in 21-day sprint`}
          tone="secondary"
          icon={<FolderKanban size={18} />}
        />
        <StatTile
          label="Learning Progress"
          value={`${learningPct}%`}
          sublabel={`${totalLearningHours}h logged across ${state.skills.length} tracks`}
          tone="tertiary"
          icon={<BookOpen size={18} />}
        />
        <StatTile
          label="Daily Consistency"
          value={`${habitsConsistencyToday}%`}
          sublabel={`${habitsTodayDone}/${state.habits.length} habits · best streak ${topStreak}d`}
          icon={<Flame size={18} />}
        />
      </section>

      {/* Priorities + Systems Snapshot */}
      <section className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Today's Priorities */}
        <article className="glass-card p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#111111]">
                Today&apos;s Priorities
              </h2>
              <p className="mt-0.5 text-xs text-[#5F5F5F]">
                {totalTasks} total · {completedTasks} completed · {remainingTasks} remaining
              </p>
            </div>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 rounded-full bg-[#F1F1EE] px-3 py-1.5 text-xs font-semibold text-[#111111] transition hover:bg-[#E5E5E0]"
            >
              Open Tasks
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {todaysPriorities.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4D4CE]/70 bg-[#F5F5F2]/40 p-6 text-center">
              <CheckCircle2 size={28} className="mb-2 text-[#111111]/70" />
              <p className="text-sm font-semibold text-[#111111]">
                No pending daily or high-priority tasks.
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#5F5F5F]">
                Add your next commitment to turn your long-term goals into daily execution.
              </p>
              <button
                type="button"
                onClick={openQuickAdd}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
              >
                <Plus size={14} />
                Add First Task
              </button>
            </div>
          ) : (
            <ul className="space-y-2">
              {todaysPriorities.map((task) => (
                <li
                  key={task.id}
                  className="glass-subcard flex items-center justify-between gap-3 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Circle size={18} className="shrink-0 text-[#7B7B7B] hover:text-[#111111]" />
                    <span className="truncate text-sm text-[#111111]">
                      {task.title}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-[#E8EFF7]/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#1E3A5F]">
                      {task.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#5F5F5F]">
                      {task.priority}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Goals & Deadlines */}
        <article className="glass-card flex flex-col justify-between gap-5 p-6 xl:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-[#111111]">
                Current Goals
              </h2>
              <Link
                href="/goals"
                className="text-xs font-semibold text-[#111111] hover:underline"
              >
                Manage →
              </Link>
            </div>

            <div className="space-y-3">
              {state.goals.slice(0, 4).map((goal) => {
                const doneM = goal.milestones.filter((m) => m.completed).length;
                const pct = goal.milestones.length
                  ? Math.round((doneM / goal.milestones.length) * 100)
                  : 0;
                return (
                  <div key={goal.id} className="glass-subcard p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#111111]">
                        {goal.title}
                      </span>
                      <span className="font-mono text-xs text-[#111111] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <ProgressBar percent={pct} height="h-1.5" />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#D4D4CE]/40 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5F5F5F]">
                Upcoming Deadlines
              </h3>
              <CalendarDays size={14} className="text-[#111111]" />
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[#7B7B7B]">
                No upcoming dated tasks, projects, or exams logged.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {upcomingDeadlines.map((d) => {
                  const left = todayIso ? daysUntil(d.date, todayIso) : null;
                  return (
                    <li key={d.id}>
                      <Link
                        href={d.href}
                        className="flex items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-[#F1F1EE]/60"
                      >
                        <span className="truncate text-[#111111]">
                          <span className="mr-1.5 font-mono text-[10px] text-[#3B76B8]">
                            [{d.kind}]
                          </span>
                          {d.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[#B45309]">
                          {formatShortDate(d.date)}
                          {left !== null ? ` (${left}d)` : ""}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </article>
      </section>

      {/* Bottom Life & Engineering Modules Snapshot */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Link href="/github" className="glass-card block p-5 transition hover:border-[#111111]/40">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
              <GitBranch size={16} className="text-[#111111]" />
              GitHub Activity
            </span>
            <ArrowUpRight size={15} className="text-[#7B7B7B]" />
          </div>
          <p className="font-mono text-xs text-[#3B76B8]">
            {state.settings.githubUsername?.trim()
              ? `@${state.settings.githubUsername.trim()}`
              : "Not connected"}
          </p>
          <p className="mt-2 font-display text-2xl text-[#111111] tabular-nums">
            {!state.settings.githubUsername?.trim()
              ? "Add handle"
              : githubSummary?.error
                ? githubSummary.error
                : githubSummary
                  ? githubSummary.totalContributions != null
                    ? `${githubSummary.totalContributions} contribs`
                    : `${githubSummary.recentCommits ?? 0} commits`
                  : "Syncing..."}
          </p>
          <p className="mt-1 text-xs text-[#7B7B7B]">
            {!state.settings.githubUsername?.trim()
              ? "Set your GitHub username in GitHub or Settings"
              : githubSummary?.error
                ? "GitHub temporarily unavailable"
                : githubSummary
                  ? githubSummary.publicRepos != null
                    ? `${githubSummary.publicRepos} public repos · live GitHub`
                    : "Public contribution calendar (1Y)"
                  : "Live GitHub integration"}
          </p>
        </Link>

        <Link href="/fitness" className="glass-card block p-5 transition hover:border-[#111111]/40">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
              <Dumbbell size={16} className="text-[#111111]" />
              Fitness Progress
            </span>
            <ArrowUpRight size={15} className="text-[#7B7B7B]" />
          </div>
          <p className="font-display text-2xl text-[#111111] tabular-nums">
            {latestMeasurement.weightKg > 0
              ? `${latestMeasurement.weightKg} kg`
              : "No logs"}
            {state.fitnessProfile.targetWeightKg > 0 && (
              <span className="ml-1.5 font-mono text-xs text-[#5F5F5F]">
                → {state.fitnessProfile.targetWeightKg} kg
              </span>
            )}
          </p>
          <p className="mt-1 text-xs text-[#7B7B7B]">
            {state.fitnessProfile.weeklyTargetSessions > 0
              ? `${workoutsThisWeek}/${state.fitnessProfile.weeklyTargetSessions} sessions this week`
              : `${workoutsThisWeek} sessions logged this week`}
            {state.fitnessProfile.physiqueGoals[0]
              ? ` · ${state.fitnessProfile.physiqueGoals[0]}`
              : ""}
          </p>
        </Link>

        <Link href="/finance" className="glass-card block p-5 transition hover:border-[#111111]/40">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
              <Wallet size={16} className="text-[#B45309]" />
              Monthly Budget
            </span>
            <ArrowUpRight size={15} className="text-[#7B7B7B]" />
          </div>
          <p className="font-display text-2xl text-[#B45309] tabular-nums">
            {formatInr(monthlySpent)}
          </p>
          <p className="mt-1 text-xs text-[#7B7B7B]">
            {state.financeConfig.monthlyBudget > 0
              ? `of ${formatInr(state.financeConfig.monthlyBudget)} monthly cap`
              : "Set a monthly cap in Finance"}
          </p>
        </Link>

        <div className="glass-card flex flex-col justify-between p-5">
          <p className="text-xs font-semibold text-[#111111]">
            Preparation Tracks
          </p>
          {prepTrackLinks.length > 0 ? (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {prepTrackLinks.map((track) => {
                const Icon = track.icon;
                return (
                  <Link
                    key={track.href}
                    href={track.href}
                    className="glass-subcard flex flex-col items-center gap-1 p-2.5 text-[11px] text-[#111111]"
                  >
                    <Icon size={15} className={track.tone} />
                    {track.label}
                  </Link>
                );
              })}
            </div>
          ) : (
            <Link
              href="/settings"
              className="glass-subcard mt-3 block p-3 text-center text-xs text-[#5F5F5F] hover:text-[#111111]"
            >
              Enable prep tracks in Settings →
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
