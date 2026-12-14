
"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  CalendarDays,
  X,
} from "lucide-react";

import { useTasks } from "@/app/lib/use-tasks";
import type {
  Task,
  TaskCategory,
  TaskPriority,
  TaskScope,
} from "@/app/types/task";

const categories: Array<TaskCategory | "All"> = [
  "All",
  "Career",
  "DSA",
  "Academics",
  "Fitness",
  "Personal",
  "Other",
];

const scopes: Array<{ label: string; value: TaskScope }> = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Upcoming", value: "upcoming" },
];

const emptyForm = {
  title: "",
  category: "Career" as TaskCategory,
  priority: "Medium" as TaskPriority,
  dueDate: "",
  scope: "daily" as TaskScope,
};

export default function TasksWorkspace() {
  const {
    tasks,
    isLoaded,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  } = useTasks();

  const [activeScope, setActiveScope] = useState<TaskScope>("daily");
  const [activeCategory, setActiveCategory] =
    useState<TaskCategory | "All">("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState(emptyForm);

  const visibleTasks = useMemo(() => {
    return tasks.filter((task) => {
      const categoryMatch =
        activeCategory === "All" ||
        task.category === activeCategory;

      const scopeMatch =
        activeScope === "weekly"
          ? true
          : activeScope === "upcoming"
            ? task.scope === "upcoming" || task.scope === "weekly"
            : task.scope === "daily";

      return categoryMatch && scopeMatch;
    });
  }, [tasks, activeCategory, activeScope]);

  const activeTasks = visibleTasks.filter((task) => !task.completed);

  const completedTasks = visibleTasks.filter(
    (task) => task.completed
  );

  const total = tasks.length;
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const remaining = total - completedCount;

  const completionRate = total
    ? Math.round((completedCount / total) * 100)
    : 0;

  const highPriority = tasks.filter(
    (task) => !task.completed && task.priority === "High"
  ).length;

  function openAddModal() {
    setEditingTask(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);

    setForm({
      title: task.title,
      category: task.category,
      priority: task.priority,
      dueDate: task.dueDate,
      scope: task.scope,
    });

    setModalOpen(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = form.title.trim();

    if (!title) return;

    if (editingTask) {
      updateTask(editingTask.id, {
        ...form,
        title,
      });
    } else {
      addTask({
        ...form,
        title,
      });
    }

    setModalOpen(false);
    setEditingTask(null);
    setForm(emptyForm);
  }

  if (!isLoaded) {
    return (
      <div className="px-6 py-20 text-center text-sm text-[#A5AA98]">
        Loading your tasks...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-12 md:px-10">

      {/* Page heading */}
      <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#CCFF80]">
            Personal Command Center
          </p>

          <h1 className="font-display text-4xl text-[#E0E4D2] md:text-5xl">
            Daily Tasks
          </h1>

          <p className="mt-3 text-sm text-[#A5AA98]">
            Execute the highest-leverage work first.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {scopes.map((scope) => (
            <button
              key={scope.value}
              onClick={() => setActiveScope(scope.value)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeScope === scope.value
                  ? "bg-[#CCFF80] text-[#213600]"
                  : "border border-white/10 bg-white/5 text-[#A5AA98] hover:bg-white/10"
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>
      </section>

      {/* Summary cards */}
      <section className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Completed",
            value: completedCount,
            color: "text-[#CCFF80]",
          },
          {
            label: "Remaining",
            value: remaining,
            color: "text-[#E0E4D2]",
          },
          {
            label: "Completion Rate",
            value: `${completionRate}%`,
            color: "text-[#AED278]",
          },
          {
            label: "High Priority Left",
            value: highPriority,
            color: "text-[#C4A47C]",
          },
        ].map((stat) => (
          <div key={stat.label} className="glass-card p-5">
            <p className="text-xs text-[#A5AA98]">
              {stat.label}
            </p>

            <p className={`mt-3 font-display text-3xl ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Main workspace */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">

        {/* Active queue */}
        <section className="glass-card p-5 xl:col-span-8 md:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-[#E0E4D2]">
                Active Queue
              </h2>

              <p className="mt-1 text-xs text-[#89917D]">
                {activeTasks.length} tasks remaining in this view
              </p>
            </div>

            <button
              onClick={openAddModal}
              className="flex items-center gap-2 rounded-full bg-[#CCFF80] px-4 py-2 text-xs font-bold text-[#213600] hover:bg-[#B9ED6A]"
            >
              <Plus size={15} />
              Add Task
            </button>
          </div>

          {/* Category filters */}
          <div className="mb-5 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-3 py-1.5 text-[11px] transition ${
                  activeCategory === category
                    ? "bg-[#E0E4D2] text-[#11150A]"
                    : "border border-white/10 bg-white/5 text-[#A5AA98] hover:bg-white/10"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Active tasks */}
          <div className="space-y-2">
            {activeTasks.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <CheckCircle2
                  size={32}
                  className="mb-3 text-[#CCFF80]/60"
                />

                <p className="text-sm text-[#D8DDC9]">
                  Nothing pending here.
                </p>

                <p className="mt-2 text-xs text-[#89917D]">
                  Add a task or change your filters.
                </p>
              </div>
            ) : (
              activeTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#1D2116]/80 p-3 transition hover:border-[#CCFF80]/20 sm:p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      onClick={() => toggleTask(task.id)}
                      aria-label="Mark task complete"
                      className="mt-0.5 text-[#89917D] hover:text-[#CCFF80]"
                    >
                      <Circle size={20} />
                    </button>

                    <div className="min-w-0">
                      <p className="break-words text-sm text-[#E0E4D2]">
                        {task.title}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#355102]/70 px-2 py-1 text-[10px] text-[#D8FE9E]">
                          {task.category}
                        </span>

                        <span
                          className={`rounded-full px-2 py-1 text-[10px] ${
                            task.priority === "High"
                              ? "bg-red-950/60 text-red-300"
                              : task.priority === "Medium"
                                ? "bg-[#463522] text-[#F2DEC4]"
                                : "bg-white/10 text-[#A5AA98]"
                          }`}
                        >
                          {task.priority}
                        </span>

                        {task.dueDate && (
                          <span className="font-mono text-[10px] text-[#89917D]">
                            {task.dueDate}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => openEditModal(task)}
                      aria-label="Edit task"
                      className="rounded-full p-2 text-[#A5AA98] hover:bg-white/10 hover:text-[#CCFF80]"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      onClick={() => {
                        if (window.confirm("Delete this task?")) {
                          deleteTask(task.id);
                        }
                      }}
                      aria-label="Delete task"
                      className="rounded-full p-2 text-[#A5AA98] hover:bg-red-950/60 hover:text-red-300"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right column */}
        <div className="space-y-5 xl:col-span-4">

          {/* Progress */}
          <section className="glass-card p-5">
            <h2 className="font-display text-xl text-[#E0E4D2]">
              Execution Progress
            </h2>

            <div className="mt-5 flex items-end justify-between">
              <span className="font-display text-4xl text-[#CCFF80]">
                {completionRate}%
              </span>

              <span className="pb-1 text-xs text-[#A5AA98]">
                {completedCount}/{total} completed
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#CCFF80] transition-all duration-300"
                style={{ width: `${completionRate}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-[#89917D]">
              Progress is calculated from your saved tasks.
            </p>
          </section>

          {/* Completed */}
          <section className="glass-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl text-[#E0E4D2]">
                Completed
              </h2>

              <span className="font-mono text-xs text-[#CCFF80]">
                {completedTasks.length} done
              </span>
            </div>

            {completedTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#89917D]">
                Completed tasks will appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {completedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 rounded-lg bg-white/[0.04] p-2"
                  >
                    <button
                      onClick={() => toggleTask(task.id)}
                      aria-label="Restore task"
                      className="text-[#CCFF80]"
                    >
                      <CheckCircle2 size={17} />
                    </button>

                    <span className="min-w-0 flex-1 truncate text-xs text-[#89917D] line-through">
                      {task.title}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Task guidance */}
          <section className="glass-card p-5">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="text-[#CCFF80]" />
              <h2 className="font-display text-lg text-[#E0E4D2]">
                Stay consistent
              </h2>
            </div>

            <p className="mt-3 text-xs leading-6 text-[#A5AA98]">
              Focus on completing your highest-priority commitments.
              Consistency matters more than an occasional perfect day.
            </p>
          </section>
        </div>
      </div>

      {/* Add / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191D12] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2
                id="task-modal-title"
                className="font-display text-2xl text-[#E0E4D2]"
              >
                {editingTask ? "Edit Task" : "Add Task"}
              </h2>

              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-2 text-[#A5AA98] hover:bg-white/10"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-xs text-[#A5AA98]">
                  Task title
                </label>

                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="What needs to get done?"
                  className="w-full rounded-xl border border-white/10 bg-[#272C1F] px-4 py-3 text-sm text-[#E0E4D2] outline-none focus:border-[#CCFF80]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-2 block text-xs text-[#A5AA98]">
                    Category
                  </label>

                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        category: event.target.value as TaskCategory,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#272C1F] px-3 py-3 text-sm text-[#E0E4D2] outline-none"
                  >
                    {categories
                      .filter(
                        (category): category is TaskCategory =>
                          category !== "All"
                      )
                      .map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-[#A5AA98]">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: event.target.value as TaskPriority,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#272C1F] px-3 py-3 text-sm text-[#E0E4D2] outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs text-[#A5AA98]">
                  Due date
                </label>

                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({ ...form, dueDate: event.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#272C1F] px-4 py-3 text-sm text-[#E0E4D2] outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs text-[#A5AA98]">
                  Timeframe
                </label>

                <select
                  value={form.scope}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      scope: event.target.value as TaskScope,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#272C1F] px-4 py-3 text-sm text-[#E0E4D2] outline-none"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="upcoming">Upcoming</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-white/10 px-5 py-2.5 text-xs text-[#A5AA98] hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-full bg-[#CCFF80] px-6 py-2.5 text-xs font-bold text-[#213600] hover:bg-[#B9ED6A]"
                >
                  {editingTask ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
