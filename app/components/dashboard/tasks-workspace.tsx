"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import {
  formatShortDate,
  getMonthDays,
  toIsoDate,
} from "@/app/lib/date-utils";
import type { Task, TaskCategory, TaskScope } from "@/app/types/task";
import { EmptyState, PageHero, ProgressBar, StatTile } from "../ui/glass-primitives";
import TaskModal, { TASK_CATEGORIES } from "../tasks/task-modal";

const categories: Array<TaskCategory | "All"> = ["All", ...TASK_CATEGORIES];

const scopes: Array<{ label: string; value: TaskScope | "all" }> = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Upcoming", value: "upcoming" },
  { label: "All", value: "all" },
];

function priorityBadge(priority: Task["priority"]) {
  if (priority === "High") return "bg-[#93000A]/75 text-[#FFDAD6]";
  if (priority === "Medium") return "bg-[#4A360A] text-[#FFDEA7]";
  return "bg-[#303445] text-[#C2C5DB]";
}

export default function TasksWorkspace() {
  const { state, isLoaded, toggleTask, deleteTask } = useOsStore();

  const [activeScope, setActiveScope] = useState<TaskScope | "all">("daily");
  const [activeCategory, setActiveCategory] = useState<TaskCategory | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const currentYearMonth = useMemo(() => {
    const d = todayIso ? new Date(`${todayIso}T00:00:00`) : new Date(2026, 11, 15);
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    };
  }, [todayIso]);

  const monthGrid = useMemo(
    () => getMonthDays(currentYearMonth.year, currentYearMonth.month),
    [currentYearMonth.year, currentYearMonth.month]
  );

  const dueDatesSet = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of state.tasks) {
      if (!t.completed && t.dueDate) {
        map.set(t.dueDate, (map.get(t.dueDate) ?? 0) + 1);
      }
    }
    return map;
  }, [state.tasks]);

  // Single source of truth: visibleTasks drives BOTH lists AND summary metrics
  const visibleTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.tasks.filter((task) => {
      const categoryMatch =
        activeCategory === "All" || task.category === activeCategory;

      const scopeMatch =
        activeScope === "all"
          ? true
          : activeScope === "weekly"
            ? task.scope === "weekly" || task.scope === "daily"
            : task.scope === activeScope;

      const dateMatch = !selectedDate || task.dueDate === selectedDate;

      const searchMatch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q);

      return categoryMatch && scopeMatch && dateMatch && searchMatch;
    });
  }, [state.tasks, activeCategory, activeScope, selectedDate, searchQuery]);

  const activeTasks = useMemo(
    () => visibleTasks.filter((task) => !task.completed),
    [visibleTasks]
  );

  const completedTasks = useMemo(
    () => visibleTasks.filter((task) => task.completed),
    [visibleTasks]
  );

  const total = visibleTasks.length;
  const completedCount = completedTasks.length;
  const remaining = activeTasks.length;
  const completionRate = total ? Math.round((completedCount / total) * 100) : 0;
  const highPriority = activeTasks.filter((t) => t.priority === "High").length;

  const overallPendingCount = state.tasks.filter((t) => !t.completed).length;

  const goalNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of state.goals) map.set(g.id, g.title);
    return map;
  }, [state.goals]);

  const projectNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of state.projects) map.set(p.id, p.name);
    return map;
  }, [state.projects]);

  function openAddModal() {
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  if (!isLoaded) {
    return (
      <div className="py-20 text-center text-sm text-[#C2C5DB]">
        Loading your tasks...
      </div>
    );
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Daily Tasks"
        description="Execute the highest-leverage work first. Every statistic reflects the exact tasks in your active view."
        actions={
          <div className="inline-flex items-center rounded-full border border-[#424658]/50 bg-[#202333]/75 p-1 backdrop-blur-xl">
            {scopes.map((scope) => (
              <button
                key={scope.value}
                type="button"
                onClick={() => setActiveScope(scope.value)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeScope === scope.value
                    ? "bg-[#C6B8FF] text-[#1D0E4D]"
                    : "text-[#C2C5DB] hover:text-[#DEE1F8]"
                }`}
              >
                {scope.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Summary Strip — always synced with visibleTasks */}
      <section
        aria-label="Task Summary"
        className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatTile
          label="Completed in View"
          value={completedCount}
          sublabel={`${total} total in filter`}
          tone="primary"
        />
        <StatTile
          label="Remaining"
          value={remaining}
          sublabel={`${overallPendingCount} pending across all scopes`}
        />
        <StatTile
          label="Completion Rate"
          value={`${completionRate}%`}
          sublabel="Auto-computed from view"
          tone="secondary"
        />
        <StatTile
          label="High Priority Left"
          value={highPriority}
          sublabel="Urgent commitments"
          tone="tertiary"
        />
      </section>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Active Queue */}
        <section className="glass-card p-5 md:p-6 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#DEE1F8]">
                Active Queue
              </h2>
              <p className="mt-0.5 text-xs text-[#8C90A4]">
                {activeTasks.length} pending{" "}
                {selectedDate ? `on ${formatShortDate(selectedDate)}` : `in ${activeScope}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="rounded-full border border-[#DDD4FF]/40 bg-[#003D5E]/60 px-3 py-1.5 font-mono text-[11px] text-[#CCE5FF]"
                >
                  Date: {formatShortDate(selectedDate)} ×
                </button>
              )}
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D] transition hover:bg-[#DDD4FF]"
              >
                <Plus size={15} />
                Add Task
              </button>
            </div>
          </div>

          {/* Search + Category Filter Chips */}
          <div className="mb-5 flex flex-col gap-3">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C90A4]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by title or notes..."
                className="w-full rounded-xl border border-[#424658]/50 bg-[#25293A]/70 py-2 pr-4 pl-9 text-xs text-[#DEE1F8] outline-none transition focus:border-[#DDD4FF]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    activeCategory === category
                      ? "bg-[#DEE1F8] text-[#0F1322]"
                      : "border border-[#424658]/50 bg-[#25293A]/80 text-[#C2C5DB] hover:text-[#DEE1F8]"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {activeTasks.length === 0 ? (
            <EmptyState
              icon={<Inbox size={30} />}
              title="No pending tasks match this view"
              description="Switch timeframes, clear the date/category filter, or add a concrete task to get moving."
              action={
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C6B8FF] px-4 py-2 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
                >
                  <Plus size={14} />
                  Create Task
                </button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {activeTasks.map((task) => {
                const linkedGoal = task.goalId
                  ? goalNameById.get(task.goalId)
                  : undefined;
                const linkedProject = task.projectId
                  ? projectNameById.get(task.projectId)
                  : undefined;

                return (
                  <li
                    key={task.id}
                    className="glass-subcard flex items-start justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label="Mark task complete"
                        className="mt-0.5 text-[#8C90A4] transition hover:text-[#DDD4FF]"
                      >
                        <Circle size={20} />
                      </button>

                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-[#DEE1F8]">
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="mt-1 break-words text-xs leading-5 text-[#C2C5DB]">
                            {task.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#003D5E]/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#CCE5FF]">
                            {task.category}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityBadge(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                          <span className="rounded-full bg-[#303445] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#C2C5DB]">
                            {task.scope}
                          </span>
                          {task.dueDate && (
                            <span className="font-mono text-[11px] text-[#C2C5DB]">
                              {formatShortDate(task.dueDate)}
                            </span>
                          )}
                          {linkedGoal && (
                            <span className="rounded-full border border-[#424658]/70 px-2 py-0.5 text-[10px] text-[#8FCBFF]">
                              Goal: {linkedGoal}
                            </span>
                          )}
                          {linkedProject && (
                            <span className="rounded-full border border-[#424658]/70 px-2 py-0.5 text-[10px] text-[#E6C58D]">
                              Project: {linkedProject}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        aria-label="Edit task"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#C2C5DB] transition hover:bg-[#303445] hover:text-[#DDD4FF]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label="Delete task"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#C2C5DB] transition hover:bg-[#93000A]/70 hover:text-[#FFDAD6]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Column: Calendar + Execution + Completed */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Interactive Calendar View */}
          <article className="glass-card p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#DEE1F8]">
                {currentYearMonth.label}
              </h2>
              <span className="font-mono text-xs text-[#DDD4FF]">
                {selectedDate ? formatShortDate(selectedDate) : "All Dates"}
              </span>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-[#8C90A4]">
              <span>M</span>
              <span>T</span>
              <span>W</span>
              <span>T</span>
              <span>F</span>
              <span>S</span>
              <span>S</span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs tabular-nums">
              {Array.from({ length: monthGrid.leadingEmpty }).map((_, idx) => (
                <span key={`empty-${idx}`} className="py-1.5" />
              ))}
              {monthGrid.days.map((iso) => {
                const dayNum = Number(iso.slice(-2));
                const isToday = iso === todayIso;
                const isSelected = iso === selectedDate;
                const hasDue = dueDatesSet.has(iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() =>
                      setSelectedDate((prev) => (prev === iso ? null : iso))
                    }
                    className={`relative rounded-lg py-1.5 transition ${
                      isSelected
                        ? "bg-[#DEE1F8] font-bold text-[#0F1322]"
                        : isToday
                          ? "bg-[#C6B8FF] font-semibold text-[#1D0E4D]"
                          : hasDue
                            ? "bg-[#25293A] text-[#DEE1F8] hover:bg-[#303445]"
                            : "text-[#C2C5DB] hover:bg-[#25293A]/70"
                    }`}
                  >
                    {dayNum}
                    {hasDue && !isToday && !isSelected && (
                      <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#DDD4FF]" />
                    )}
                  </button>
                );
              })}
            </div>
          </article>

          {/* Progress */}
          <article className="glass-card p-5 md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#DEE1F8]">
                Execution Progress
              </h2>
              <CalendarDays size={16} className="text-[#DDD4FF]" />
            </div>
            <div className="mb-3 flex items-end justify-between">
              <span className="font-display text-4xl font-medium text-[#DDD4FF] tabular-nums">
                {completionRate}%
              </span>
              <span className="pb-1 font-mono text-xs text-[#C2C5DB]">
                {completedCount}/{total} done
              </span>
            </div>
            <ProgressBar percent={completionRate} />
          </article>

          {/* Completed */}
          <article className="glass-card p-5 md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#DEE1F8]">
                Completed
              </h2>
              <span className="font-mono text-xs text-[#DDD4FF] tabular-nums">
                {completedTasks.length} done
              </span>
            </div>

            {completedTasks.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#8C90A4]">
                Completed tasks in this view appear here.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {completedTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#25293A]/45 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <CheckCircle2 size={17} className="shrink-0 text-[#DDD4FF]" />
                      <span className="truncate text-xs text-[#8C90A4] line-through">
                        {task.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label="Delete completed task"
                      className="text-[#8C90A4] transition hover:text-[#FFB4AB]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>

      {modalOpen && (
        <TaskModal
          key={editingTask?.id ?? "new"}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingTask(null);
          }}
          editingTask={editingTask}
          defaultScope={activeScope === "all" ? "daily" : activeScope}
          defaultCategory={activeCategory === "All" ? "Coding" : activeCategory}
        />
      )}
    </div>
  );
}
