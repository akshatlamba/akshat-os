"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Circle, Moon, Plus, Trash2 } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import {
  computeHabitStreak,
  formatShortDate,
  getMonthDays,
  getWeekDays,
  getWeekStartIso,
  toIsoDate,
} from "@/app/lib/date-utils";
import type { SleepLog } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  StatTile,
} from "../ui/glass-primitives";

export default function HabitsWorkspace() {
  const { state, updateState } = useOsStore();
  const [habitModal, setHabitModal] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [habitCategory, setHabitCategory] = useState("Discipline");

  const [sleepBed, setSleepBed] = useState("23:00");
  const [sleepWake, setSleepWake] = useState("06:30");
  const [sleepHours, setSleepHours] = useState("7.5");
  const [sleepQuality, setSleepQuality] = useState<SleepLog["quality"]>(4);

  const [routineTime, setRoutineTime] = useState("08:00");
  const [routineTitle, setRoutineTitle] = useState("");

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const weekDays = useMemo(
    () =>
      todayIso
        ? getWeekDays(getWeekStartIso(new Date(`${todayIso}T00:00:00`)))
        : [],
    [todayIso]
  );

  const todayDone = todayIso
    ? state.habits.filter((h) => h.completedDates.includes(todayIso)).length
    : 0;
  const todayPct = state.habits.length
    ? Math.round((todayDone / state.habits.length) * 100)
    : 0;

  const streaks = state.habits.map((h) => ({
    id: h.id,
    current: todayIso ? computeHabitStreak(h.completedDates, todayIso) : 0,
    best: Math.max(
      h.bestStreak,
      todayIso ? computeHabitStreak(h.completedDates, todayIso) : 0
    ),
  }));

  const longestActive = streaks.reduce((m, s) => Math.max(m, s.current), 0);
  const bestAllTime = streaks.reduce((m, s) => Math.max(m, s.best), 0);

  const weeklyChecks = weekDays.reduce(
    (sum, d) =>
      sum + state.habits.filter((h) => h.completedDates.includes(d)).length,
    0
  );
  const weeklyPossible = weekDays.length * state.habits.length;
  const weeklyPct = weeklyPossible
    ? Math.round((weeklyChecks / weeklyPossible) * 100)
    : 0;

  const avgSleep = state.sleepLogs.length
    ? (
        state.sleepLogs.slice(0, 7).reduce((s, l) => s + l.hours, 0) /
        Math.min(7, state.sleepLogs.length)
      ).toFixed(1)
    : "--";

  const currentMonth = useMemo(() => {
    const d = todayIso ? new Date(`${todayIso}T00:00:00`) : new Date(2026, 11, 15);
    return {
      label: d.toLocaleDateString("en-IN", { month: "long" }),
      ...getMonthDays(d.getFullYear(), d.getMonth()),
    };
  }, [todayIso]);

  function toggleHabitForDate(habitId: string, dateIso: string) {
    if (!dateIso) return;
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(dateIso);
        const nextDates = exists
          ? h.completedDates.filter((d) => d !== dateIso)
          : [...h.completedDates, dateIso];
        const nextStreak = computeHabitStreak(nextDates, todayIso || dateIso);
        return {
          ...h,
          completedDates: nextDates,
          bestStreak: Math.max(h.bestStreak, nextStreak),
        };
      }),
    }));
  }

  function createHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!habitName.trim()) return;
    updateState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: crypto.randomUUID(),
          name: habitName.trim(),
          category: habitCategory,
          completedDates: [],
          bestStreak: 0,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setHabitName("");
    setHabitModal(false);
  }

  function logSleep(e: React.FormEvent) {
    e.preventDefault();
    const hrs = Number(sleepHours);
    if (!hrs || hrs <= 0 || !todayIso) return;
    const entry: SleepLog = {
      id: crypto.randomUUID(),
      date: todayIso,
      bedTime: sleepBed,
      wakeTime: sleepWake,
      hours: hrs,
      quality: sleepQuality,
    };
    updateState((prev) => ({
      ...prev,
      sleepLogs: [entry, ...prev.sleepLogs.filter((l) => l.date !== todayIso)],
    }));
  }

  function addRoutineBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!routineTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      routineBlocks: [
        ...prev.routineBlocks,
        {
          id: crypto.randomUUID(),
          time: routineTime,
          title: routineTitle.trim(),
          category: "Routine",
          enabled: true,
        },
      ].sort((a, b) => a.time.localeCompare(b.time)),
    }));
    setRoutineTitle("");
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Habits & Routine"
        description="Fix inconsistency through simple daily non-negotiables, streak tracking, sleep logging, and a structured daily schedule."
        actions={
          <button
            type="button"
            onClick={() => setHabitModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
          >
            <Plus size={15} /> New Habit
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Today's Completion"
          value={`${todayPct}%`}
          sublabel={`${todayDone} / ${state.habits.length} done`}
          tone="primary"
        />
        <StatTile label="Active Best Streak" value={`${longestActive}d`} />
        <StatTile
          label="All-Time Best"
          value={`${bestAllTime}d`}
          tone="secondary"
        />
        <StatTile
          label="Weekly Consistency"
          value={`${weeklyPct}%`}
          sublabel={`Avg sleep: ${avgSleep}h`}
          tone="tertiary"
        />
      </section>

      {/* Today's Habits + Weekly Matrix */}
      <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-12">
        <article className="glass-card p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#DEE1F8]">
              Today&apos;s Habits
            </h2>
            <span className="font-mono text-xs text-[#DDD4FF]">
              {todayDone} / {state.habits.length} done
            </span>
          </div>
          {state.habits.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={26} />}
              title="No daily habits yet"
              description="Create your first daily habit to start tracking streaks and consistency."
              action={
                <button
                  type="button"
                  onClick={() => setHabitModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D]"
                >
                  <Plus size={14} /> New Habit
                </button>
              }
            />
          ) : (
          <ul className="space-y-2">
            {state.habits.map((h) => {
              const done = Boolean(todayIso && h.completedDates.includes(todayIso));
              const streakInfo = streaks.find((s) => s.id === h.id);
              return (
                <li
                  key={h.id}
                  className="glass-subcard flex items-center justify-between gap-2 px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleHabitForDate(h.id, todayIso)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {done ? (
                      <CheckCircle2 size={19} className="shrink-0 text-[#DDD4FF]" />
                    ) : (
                      <Circle size={19} className="shrink-0 text-[#8C90A4]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#DEE1F8]">
                        {h.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#8C90A4]">
                        Streak: {streakInfo?.current ?? 0}d · Best:{" "}
                        {streakInfo?.best ?? 0}d
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        habits: prev.habits.filter((x) => x.id !== h.id),
                      }))
                    }
                    aria-label="Delete habit"
                    className="text-[#8C90A4] hover:text-[#FFB4AB]"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
          )}
        </article>

        <article className="glass-card p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                Weekly Habit Matrix
              </h2>
              <p className="text-xs text-[#C2C5DB]">
                Click any day cell to record or correct past completions.
              </p>
            </div>
            <span className="font-mono text-xs text-[#8FCBFF]">
              {weeklyPct}% weekly avg
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#424658]/40 text-[#8C90A4]">
                  <th className="py-2 pr-3 font-sans">Habit</th>
                  {["M", "T", "W", "T", "F", "S", "S"].map((day, idx) => (
                    <th
                      key={`${day}-${idx}`}
                      className={`py-2 text-center ${
                        weekDays[idx] === todayIso ? "text-[#DDD4FF]" : ""
                      }`}
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#424658]/25">
                {state.habits.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-sans text-xs text-[#DEE1F8]">
                      {h.name}
                    </td>
                    {weekDays.map((dayIso) => {
                      const checked = h.completedDates.includes(dayIso);
                      return (
                        <td key={dayIso} className="text-center">
                          <button
                            type="button"
                            onClick={() => toggleHabitForDate(h.id, dayIso)}
                            title={`${h.name} on ${dayIso}`}
                            className={`h-7 w-7 rounded-full transition ${
                              checked
                                ? "text-[#DDD4FF] hover:bg-[#003D5E]/50"
                                : "text-[#8C90A4] hover:bg-[#25293A]"
                            }`}
                          >
                            {checked ? "●" : "○"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>

      {/* Monthly Heatmap + Sleep + Daily Routine */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="glass-card p-6 lg:col-span-4">
          <h2 className="mb-3 text-base font-semibold text-[#DEE1F8]">
            {currentMonth.label} Consistency Heatmap
          </h2>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: currentMonth.leadingEmpty }).map((_, idx) => (
              <span key={`le-${idx}`} className="h-8" />
            ))}
            {currentMonth.days.map((iso) => {
              const done = state.habits.filter((h) =>
                h.completedDates.includes(iso)
              ).length;
              const ratio = state.habits.length
                ? done / state.habits.length
                : 0;
              const isToday = iso === todayIso;
              const bg =
                ratio === 0
                  ? "bg-[#303445]/60 text-[#8C90A4]"
                  : ratio < 0.5
                    ? "bg-[#003D5E] text-[#CCE5FF]"
                    : ratio < 0.85
                      ? "bg-[#8FCBFF]/80 text-[#1D0E4D]"
                      : "bg-[#C6B8FF] text-[#1D0E4D]";
              return (
                <div
                  key={iso}
                  title={`${iso}: ${done}/${state.habits.length}`}
                  className={`flex h-8 items-center justify-center rounded-md font-mono text-[11px] ${bg} ${
                    isToday ? "ring-2 ring-[#DEE1F8]" : ""
                  }`}
                >
                  {Number(iso.slice(-2))}
                </div>
              );
            })}
          </div>
        </article>

        <article className="glass-card space-y-4 p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Moon size={16} className="text-[#DDD4FF]" />
            <h2 className="text-base font-semibold text-[#DEE1F8]">
              Sleep Tracker
            </h2>
          </div>

          <form onSubmit={logSleep} className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] text-[#8C90A4]">
                  Bedtime
                </label>
                <input
                  type="time"
                  value={sleepBed}
                  onChange={(e) => setSleepBed(e.target.value)}
                  className="w-full rounded-lg border border-[#424658]/60 bg-[#25293A] px-2 py-1.5 font-mono text-xs text-[#DEE1F8]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-[#8C90A4]">
                  Wake
                </label>
                <input
                  type="time"
                  value={sleepWake}
                  onChange={(e) => setSleepWake(e.target.value)}
                  className="w-full rounded-lg border border-[#424658]/60 bg-[#25293A] px-2 py-1.5 font-mono text-xs text-[#DEE1F8]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-[#8C90A4]">
                  Hours
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="16"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  className="w-full rounded-lg border border-[#424658]/60 bg-[#25293A] px-2 py-1.5 font-mono text-xs text-[#DEE1F8]"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <select
                value={sleepQuality}
                onChange={(e) =>
                  setSleepQuality(Number(e.target.value) as SleepLog["quality"])
                }
                className="rounded-lg border border-[#424658]/60 bg-[#25293A] px-2.5 py-1.5 text-xs text-[#DEE1F8]"
              >
                <option value={5}>Quality: 5/5 (Deep)</option>
                <option value={4}>Quality: 4/5 (Good)</option>
                <option value={3}>Quality: 3/5 (Okay)</option>
                <option value={2}>Quality: 2/5 (Restless)</option>
                <option value={1}>Quality: 1/5 (Poor)</option>
              </select>
              <button
                type="submit"
                className="rounded-full bg-[#C6B8FF] px-4 py-1.5 text-xs font-bold text-[#1D0E4D]"
              >
                Log Sleep
              </button>
            </div>
          </form>

          <ul className="space-y-1.5 border-t border-[#424658]/35 pt-3">
            {state.sleepLogs.slice(0, 4).map((l) => (
              <li
                key={l.id}
                className="flex justify-between font-mono text-xs text-[#C2C5DB]"
              >
                <span>
                  {formatShortDate(l.date)} ({l.bedTime}–{l.wakeTime})
                </span>
                <span className="text-[#DDD4FF]">
                  {l.hours}h · {l.quality}/5
                </span>
              </li>
            ))}
          </ul>
        </article>

        <article className="glass-card space-y-3 p-6 lg:col-span-4">
          <h2 className="text-base font-semibold text-[#DEE1F8]">
            Daily Routine Anchor
          </h2>
          <ul className="space-y-1.5">
            {state.routineBlocks.map((b) => (
              <li
                key={b.id}
                className="glass-subcard flex items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-mono text-[#DDD4FF]">{b.time}</span>
                  <span className="truncate text-[#DEE1F8]">{b.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      routineBlocks: prev.routineBlocks.filter(
                        (x) => x.id !== b.id
                      ),
                    }))
                  }
                  aria-label="Delete routine block"
                  className="text-[#8C90A4] hover:text-[#FFB4AB]"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={addRoutineBlock} className="flex gap-1.5 pt-1">
            <input
              type="time"
              value={routineTime}
              onChange={(e) => setRoutineTime(e.target.value)}
              className="rounded-lg border border-[#424658]/60 bg-[#25293A] px-2 py-1.5 font-mono text-xs text-[#DEE1F8]"
            />
            <input
              value={routineTitle}
              onChange={(e) => setRoutineTitle(e.target.value)}
              placeholder="Routine block..."
              className="min-w-0 flex-1 rounded-lg border border-[#424658]/60 bg-[#25293A] px-2.5 py-1.5 text-xs text-[#DEE1F8]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#303445] px-3 py-1.5 text-xs font-semibold text-[#DDD4FF]"
            >
              Add
            </button>
          </form>
        </article>
      </div>

      <ModalDialog
        open={habitModal}
        onClose={() => setHabitModal(false)}
        title="Create Custom Habit"
      >
        <form onSubmit={createHabit} className="flex flex-col gap-3">
          <input
            required
            value={habitName}
            onChange={(e) => setHabitName(e.target.value)}
            placeholder="e.g., 10k steps / Read 20 pages"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8]"
          />
          <input
            value={habitCategory}
            onChange={(e) => setHabitCategory(e.target.value)}
            placeholder="Category"
            className="rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-xs text-[#DEE1F8]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-5 py-2 text-xs font-bold text-[#1D0E4D]"
          >
            Add Habit
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
