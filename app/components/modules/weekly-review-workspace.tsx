"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Save,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import {
  addDaysIso,
  formatInr,
  formatShortDate,
  getWeekDays,
  getWeekStartIso,
  toIsoDate,
} from "@/app/lib/date-utils";
import { PageHero, ProgressBar, StatTile } from "../ui/glass-primitives";

export default function WeeklyReviewWorkspace() {
  const { state, updateState } = useOsStore();

  const currentWeekStart = useSyncExternalStore(
    () => () => {},
    () => getWeekStartIso(new Date()),
    () => "2026-12-14"
  );

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [githubDaily, setGithubDaily] = useState<Record<string, number>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);
  const weekEnd = weekDays[6];

  const existingReflection = state.reflections[weekStart];
  const [wins, setWins] = useState(existingReflection?.wins ?? "");
  const [timeWasted, setTimeWasted] = useState(
    existingReflection?.timeWasted ?? ""
  );
  const [nextFocus, setNextFocus] = useState(
    existingReflection?.nextWeekFocus ?? ""
  );
  const [rating, setRating] = useState(existingReflection?.rating ?? 7);

  function selectWeek(nextStart: string) {
    setWeekStart(nextStart);
    const ref = state.reflections[nextStart];
    setWins(ref?.wins ?? "");
    setTimeWasted(ref?.timeWasted ?? "");
    setNextFocus(ref?.nextWeekFocus ?? "");
    setRating(ref?.rating ?? 7);
    setSavedNotice(false);
  }

  useEffect(() => {
    const username = state.settings.githubUsername?.trim();
    if (!username) return;
    let active = true;
    fetch(`/api/github?username=${encodeURIComponent(username)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.dailyActivity) {
          setGithubDaily(json.dailyActivity);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [state.settings.githubUsername]);

  const metrics = useMemo(() => {
    const daySet = new Set(weekDays);

    const tasksCompleted = state.tasks.filter((t) => {
      if (!t.completed) return false;
      const doneDate = (t.completedAt ?? t.createdAt).slice(0, 10);
      return daySet.has(doneDate) || (t.dueDate && daySet.has(t.dueDate));
    }).length;

    const tasksMissed = state.tasks.filter(
      (t) =>
        !t.completed &&
        t.dueDate &&
        t.dueDate <= weekEnd &&
        t.dueDate >= weekStart
    ).length;

    const weekLogs = state.studyLogs.filter((l) => daySet.has(l.date));
    const codingHours = weekLogs
      .filter((l) => l.domain === "coding")
      .reduce((s, l) => s + l.hours, 0);
    const learningHours = weekLogs.reduce((s, l) => s + l.hours, 0);

    const githubContribs = weekDays.reduce(
      (sum, d) => sum + (githubDaily[d] ?? 0),
      0
    );

    const projectsProgressed = state.projects.filter(
      (p) =>
        p.status === "In Progress" ||
        p.status === "Shipped" ||
        state.tasks.some(
          (t) =>
            t.projectId === p.id &&
            t.completed &&
            daySet.has((t.completedAt ?? t.createdAt).slice(0, 10))
        )
    ).length;

    const fitnessSessions = state.workouts.filter((w) =>
      daySet.has(w.date)
    ).length;

    const weekExpenses = state.transactions.filter(
      (t) => t.type === "expense" && daySet.has(t.date)
    );
    const moneySpent = weekExpenses.reduce((s, t) => s + t.amount, 0);
    const unnecessarySpent = weekExpenses
      .filter((t) => t.unnecessary)
      .reduce((s, t) => s + t.amount, 0);

    const habitChecks = weekDays.reduce(
      (sum, d) =>
        sum + state.habits.filter((h) => h.completedDates.includes(d)).length,
      0
    );
    const habitMax = weekDays.length * state.habits.length;
    const habitPct = habitMax ? Math.round((habitChecks / habitMax) * 100) : 0;

    const goalsCompleted = state.goals.filter(
      (g) =>
        g.milestones.length > 0 && g.milestones.every((m) => m.completed)
    ).length;
    const milestonesCompleted = state.goals.reduce(
      (s, g) => s + g.milestones.filter((m) => m.completed).length,
      0
    );

    const overdueCount = todayIso
      ? state.tasks.filter(
          (t) => !t.completed && t.dueDate && t.dueDate < todayIso
        ).length
      : 0;

    return {
      tasksCompleted,
      tasksMissed,
      codingHours: Number(codingHours.toFixed(1)),
      learningHours: Number(learningHours.toFixed(1)),
      githubContribs,
      projectsProgressed,
      fitnessSessions,
      moneySpent,
      unnecessarySpent,
      habitPct,
      goalsCompleted,
      milestonesCompleted,
      overdueCount,
    };
  }, [
    weekDays,
    weekStart,
    weekEnd,
    state.tasks,
    state.studyLogs,
    state.projects,
    state.workouts,
    state.transactions,
    state.habits,
    state.goals,
    githubDaily,
    todayIso,
  ]);

  function saveReflection(e: React.FormEvent) {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      reflections: {
        ...prev.reflections,
        [weekStart]: {
          weekStart,
          wins: wins.trim(),
          timeWasted: timeWasted.trim(),
          nextWeekFocus: nextFocus.trim(),
          rating,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
    setSavedNotice(true);
  }

  // Honest diagnostic signals derived strictly from stored data
  const diagnostics: Array<{ type: "good" | "warn"; text: string }> = [];
  if (metrics.tasksCompleted > 0) {
    diagnostics.push({
      type: "good",
      text: `Completed ${metrics.tasksCompleted} task${metrics.tasksCompleted > 1 ? "s" : ""} this week.`,
    });
  }
  if (metrics.tasksMissed > 0 || metrics.overdueCount > 0) {
    diagnostics.push({
      type: "warn",
      text: `${metrics.tasksMissed} scheduled task(s) missed in this week and ${metrics.overdueCount} overdue overall.`,
    });
  }
  if (metrics.unnecessarySpent > 0) {
    diagnostics.push({
      type: "warn",
      text: `${formatInr(metrics.unnecessarySpent)} went to unnecessary/impulse expenses out of ${formatInr(metrics.moneySpent)} spent.`,
    });
  }
  if (metrics.fitnessSessions < state.fitnessProfile.weeklyTargetSessions) {
    diagnostics.push({
      type: "warn",
      text: `Logged ${metrics.fitnessSessions}/${state.fitnessProfile.weeklyTargetSessions} target gym sessions this week.`,
    });
  } else if (metrics.fitnessSessions > 0) {
    diagnostics.push({
      type: "good",
      text: `Hit your weekly gym target (${metrics.fitnessSessions} sessions).`,
    });
  }
  if (metrics.habitPct >= 75) {
    diagnostics.push({
      type: "good",
      text: `Strong habit consistency at ${metrics.habitPct}%.`,
    });
  } else {
    diagnostics.push({
      type: "warn",
      text: `Habit consistency is ${metrics.habitPct}% — focus on core daily anchors (sleep, coding, meals).`,
    });
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Weekly Review"
        description="Brutally honest weekly summary generated strictly from your actual recorded execution across every module."
        actions={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#424658]/60 bg-[#202333]/80 px-3 py-1.5 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => selectWeek(addDaysIso(weekStart, -7))}
              aria-label="Previous week"
              className="rounded-full p-1 text-[#C2C5DB] hover:bg-[#25293A] hover:text-[#DEE1F8]"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-mono text-xs text-[#DDD4FF]">
              {formatShortDate(weekStart)} – {formatShortDate(weekEnd)}
            </span>
            <button
              type="button"
              onClick={() => selectWeek(addDaysIso(weekStart, 7))}
              aria-label="Next week"
              className="rounded-full p-1 text-[#C2C5DB] hover:bg-[#25293A] hover:text-[#DEE1F8]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        }
      />

      {/* 10 Core Weekly Audit Metrics */}
      <section className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatTile
          label="Tasks Completed"
          value={metrics.tasksCompleted}
          sublabel={`${metrics.tasksMissed} missed in week`}
          tone="primary"
        />
        <StatTile
          label="Coding / Learning"
          value={`${metrics.codingHours}h / ${metrics.learningHours}h`}
          sublabel="Coding vs total study"
          tone="secondary"
        />
        <StatTile
          label="GitHub Activity"
          value={metrics.githubContribs}
          sublabel={
            state.settings.githubUsername?.trim()
              ? `@${state.settings.githubUsername.trim()}`
              : "GitHub not connected"
          }
          icon={<GitBranch size={16} />}
        />
        <StatTile
          label="Fitness Sessions"
          value={
            state.fitnessProfile.weeklyTargetSessions > 0
              ? `${metrics.fitnessSessions} / ${state.fitnessProfile.weeklyTargetSessions}`
              : `${metrics.fitnessSessions}`
          }
          sublabel={`${metrics.projectsProgressed} active/progressed projects`}
          tone="tertiary"
        />
        <StatTile
          label="Money Spent"
          value={formatInr(metrics.moneySpent)}
          sublabel={`Impulse: ${formatInr(metrics.unnecessarySpent)}`}
          tone={metrics.unnecessarySpent > 0 ? "error" : "default"}
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Computed Accountability Diagnosis */}
        <article className="glass-card space-y-5 p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#DEE1F8]">
              Truth & Accountability Audit
            </h2>
            <p className="mt-1 text-xs text-[#C2C5DB]">
              Where you improved and where discipline slipped this week.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#C2C5DB]">Habits Maintained</span>
              <span className="font-mono text-[#DDD4FF]">{metrics.habitPct}%</span>
            </div>
            <ProgressBar percent={metrics.habitPct} />
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="glass-subcard p-3">
              <p className="text-[#8C90A4]">Goals Completed</p>
              <p className="mt-1 text-lg text-[#DDD4FF]">
                {metrics.goalsCompleted} / {state.goals.length}
              </p>
            </div>
            <div className="glass-subcard p-3">
              <p className="text-[#8C90A4]">Milestones Done</p>
              <p className="mt-1 text-lg text-[#8FCBFF]">
                {metrics.milestonesCompleted}
              </p>
            </div>
          </div>

          <ul className="space-y-2 border-t border-[#424658]/40 pt-4">
            {diagnostics.map((d, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs ${
                  d.type === "good"
                    ? "bg-[#003D5E]/45 text-[#CCE5FF]"
                    : "bg-[#4A360A]/60 text-[#FFDEA7]"
                }`}
              >
                {d.type === "good" ? (
                  <TrendingUp size={15} className="mt-0.5 shrink-0 text-[#DDD4FF]" />
                ) : (
                  <TrendingDown size={15} className="mt-0.5 shrink-0 text-[#FFB4AB]" />
                )}
                <span>{d.text}</span>
              </li>
            ))}
          </ul>
        </article>

        {/* Weekly Reflection Form */}
        <article className="glass-card p-6 lg:col-span-7">
          <h2 className="mb-1 font-display text-2xl font-medium text-[#DEE1F8]">
            Weekly Reflection Log
          </h2>
          <p className="mb-5 text-xs text-[#C2C5DB]">
            Write down concrete wins, exact time leaks, and next week&apos;s non-negotiable focus.
          </p>

          <form onSubmit={saveReflection} className="flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#DDD4FF]">
                Where I Improved / Real Wins
              </label>
              <textarea
                rows={3}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="e.g., Solved Graph DP consistently, hit 4 gym sessions, avoided late-night scrolling..."
                className="w-full rounded-xl border border-[#424658]/60 bg-[#25293A]/70 p-3 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#FFB4AB]">
                Where I Wasted Time / Excuses Made
              </label>
              <textarea
                rows={3}
                value={timeWasted}
                onChange={(e) => setTimeWasted(e.target.value)}
                placeholder="Be specific: hours lost, skipped workouts, impulse purchases, procrastination triggers..."
                className="w-full rounded-xl border border-[#424658]/60 bg-[#25293A]/70 p-3 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#8FCBFF]">
                Next Week&apos;s Top 3 Priorities
              </label>
              <textarea
                rows={2}
                value={nextFocus}
                onChange={(e) => setNextFocus(e.target.value)}
                placeholder="1. ... 2. ... 3. ..."
                className="w-full rounded-xl border border-[#424658]/60 bg-[#25293A]/70 p-3 text-xs text-[#DEE1F8] outline-none focus:border-[#DDD4FF]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-[#C2C5DB]">
                  Execution Rating ({rating}/10)
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="accent-[#C6B8FF]"
                />
              </div>

              <div className="flex items-center gap-3">
                {savedNotice && (
                  <span className="font-mono text-xs text-[#DDD4FF]">
                    Saved!
                  </span>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
                >
                  <Save size={14} /> Save Review
                </button>
              </div>
            </div>
          </form>
        </article>
      </div>
    </div>
  );
}
