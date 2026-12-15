"use client";

import { useState, useSyncExternalStore } from "react";
import { useOsStore } from "@/app/lib/os-store";
import { toIsoDate } from "@/app/lib/date-utils";
import type { Task, TaskCategory, TaskPriority, TaskScope } from "@/app/types/task";
import { ModalDialog } from "../ui/glass-primitives";

export const TASK_CATEGORIES: TaskCategory[] = [
  "Academics",
  "Coding",
  "Fitness",
  "Personal",
  "Projects",
  "Other",
];

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultScope?: TaskScope;
  defaultCategory?: TaskCategory;
}

export default function TaskModal({
  open,
  onClose,
  editingTask = null,
  defaultScope = "daily",
  defaultCategory = "Coding",
}: TaskModalProps) {
  const { state, addTask, updateTask } = useOsStore();

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => toIsoDate(new Date()),
    () => ""
  );

  const [title, setTitle] = useState(editingTask?.title ?? "");
  const [description, setDescription] = useState(editingTask?.description ?? "");
  const [category, setCategory] = useState<TaskCategory>(
    editingTask?.category ?? defaultCategory
  );
  const [priority, setPriority] = useState<TaskPriority>(
    editingTask?.priority ?? "Medium"
  );
  const [dueDate, setDueDate] = useState(editingTask?.dueDate ?? todayIso);
  const [scope, setScope] = useState<TaskScope>(editingTask?.scope ?? defaultScope);
  const [goalId, setGoalId] = useState(editingTask?.goalId ?? "");
  const [projectId, setProjectId] = useState(editingTask?.projectId ?? "");
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a clear, actionable task title.");
      return;
    }

    const payload = {
      title: trimmed,
      description: description.trim(),
      category,
      priority,
      dueDate,
      scope,
      goalId: goalId || undefined,
      projectId: projectId || undefined,
    };

    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      addTask(payload);
    }

    onClose();
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingTask ? "Edit Task" : "Add Task"}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="task-title-input"
            className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
          >
            Title
          </label>
          <input
            id="task-title-input"
            autoFocus
            required
            maxLength={140}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError("");
            }}
            placeholder="e.g., Solve 3 Graph DP problems on LeetCode"
            className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2.5 text-sm text-[#DEE1F8] outline-none transition focus:border-[#C6B8FF]"
          />
          {error && <p className="mt-1 text-xs text-[#FFB4AB]">{error}</p>}
        </div>

        <div>
          <label
            htmlFor="task-desc-input"
            className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
          >
            Description / Context (optional)
          </label>
          <textarea
            id="task-desc-input"
            rows={2}
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Specific deliverable or definition of done..."
            className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3.5 py-2 text-sm text-[#DEE1F8] outline-none transition focus:border-[#C6B8FF]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-category-select"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Category
            </label>
            <select
              id="task-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 text-sm text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            >
              {TASK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-priority-select"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Priority
            </label>
            <select
              id="task-priority-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 text-sm text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-due-input"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Due Date
            </label>
            <input
              id="task-due-input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 font-mono text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            />
          </div>

          <div>
            <label
              htmlFor="task-scope-select"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Timeframe
            </label>
            <select
              id="task-scope-select"
              value={scope}
              onChange={(e) => setScope(e.target.value as TaskScope)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 text-sm text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-goal-select"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Link to Goal
            </label>
            <select
              id="task-goal-select"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            >
              <option value="">None</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-project-select"
              className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
            >
              Link to Project
            </label>
            <select
              id="task-project-select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] px-3 py-2.5 text-xs text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
            >
              <option value="">None</option>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#25293A] px-5 py-2 text-xs font-semibold text-[#DEE1F8] transition hover:bg-[#303445]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#C6B8FF] px-6 py-2 text-xs font-bold text-[#1D0E4D] transition hover:bg-[#DDD4FF]"
          >
            {editingTask ? "Save Changes" : "Create Task"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
