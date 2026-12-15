"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Flag, Plus, Trash2 } from "lucide-react";
import { useOsStore } from "@/app/lib/os-store";
import { formatShortDate } from "@/app/lib/date-utils";
import type { Goal, GoalPillar, GoalPriority } from "@/app/types/os";
import {
  EmptyState,
  ModalDialog,
  PageHero,
  ProgressBar,
  StatTile,
} from "../ui/glass-primitives";

const PILLARS: Array<GoalPillar | "All"> = [
  "All",
  "Career",
  "Programming",
  "Competitions",
  "Personal",
];

function pillarBadge(pillar: GoalPillar) {
  if (pillar === "Career") return "bg-[#E8EFF7] text-[#1E3A5F]";
  if (pillar === "Programming") return "bg-[#E5E5E0] text-[#3B76B8]";
  if (pillar === "Competitions") return "bg-[#FEF3C7] text-[#92400E]";
  return "bg-[#F1F1EE] text-[#111111]";
}

export default function GoalsWorkspace() {
  const { state, updateState } = useOsStore();
  const [pillarFilter, setPillarFilter] = useState<GoalPillar | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [pillar, setPillar] = useState<GoalPillar>("Career");
  const [priority, setPriority] = useState<GoalPriority>("P0");
  const [horizon, setHorizon] = useState<"Long-Term" | "Short-Term">("Long-Term");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [milestonesText, setMilestonesText] = useState("");
  const [newMilestoneByGoal, setNewMilestoneByGoal] = useState<Record<string, string>>({});

  const visibleGoals = state.goals.filter(
    (g) => pillarFilter === "All" || g.pillar === pillarFilter
  );

  const totalMilestones = state.goals.reduce((s, g) => s + g.milestones.length, 0);
  const doneMilestones = state.goals.reduce(
    (s, g) => s + g.milestones.filter((m) => m.completed).length,
    0
  );
  const avgProgress = totalMilestones
    ? Math.round((doneMilestones / totalMilestones) * 100)
    : 0;

  function toggleMilestone(goalId: string, milestoneId: string) {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        return {
          ...g,
          milestones: g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, completed: !m.completed } : m
          ),
        };
      }),
    }));
  }

  function addMilestoneToGoal(goalId: string) {
    const text = (newMilestoneByGoal[goalId] ?? "").trim();
    if (!text) return;
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...g.milestones,
                { id: crypto.randomUUID(), title: text, completed: false },
              ],
            }
          : g
      ),
    }));
    setNewMilestoneByGoal((prev) => ({ ...prev, [goalId]: "" }));
  }

  function deleteGoal(goalId: string) {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  }

  function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const milestones = milestonesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        id: crypto.randomUUID(),
        title: line,
        completed: false,
      }));

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      title: title.trim(),
      pillar,
      priority,
      horizon,
      description: description.trim(),
      deadline,
      milestones,
      createdAt: new Date().toISOString(),
    };

    updateState((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
    setTitle("");
    setDescription("");
    setDeadline("");
    setMilestonesText("");
    setModalOpen(false);
  }

  return (
    <div className="animate-enter pb-10">
      <PageHero
        title="Goals & Roadmap"
        description="Translate long-term career, programming, competition, and personal ambitions into tracked milestones and linked tasks."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
          >
            <Plus size={15} />
            Add Goal
          </button>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Total Goals" value={state.goals.length} tone="default" />
        <StatTile
          label="Milestones Done"
          value={`${doneMilestones}/${totalMilestones}`}
          tone="primary"
        />
        <StatTile
          label="Overall Progress"
          value={`${avgProgress}%`}
          sublabel="From completed milestones"
          tone="secondary"
        />
        <StatTile
          label="Linked Tasks"
          value={state.tasks.filter((t) => Boolean(t.goalId)).length}
          sublabel="Tasks mapped to goals"
          tone="tertiary"
        />
      </section>

      <div className="mb-5 flex flex-wrap gap-2">
        {PILLARS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPillarFilter(p)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              pillarFilter === p
                ? "bg-[#111111] text-white"
                : "border border-[#D4D4CE]/50 bg-[#F1F1EE]/75 text-[#5F5F5F] hover:text-[#111111]"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          icon={<Flag size={30} />}
          title="No goals in this pillar yet"
          description="Create a measurable goal with concrete milestones."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
            >
              <Plus size={14} /> Add Goal
            </button>
          }
        />
      ) : (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {visibleGoals.map((goal) => {
            const doneCount = goal.milestones.filter((m) => m.completed).length;
            const pct = goal.milestones.length
              ? Math.round((doneCount / goal.milestones.length) * 100)
              : 0;
            const linkedTasks = state.tasks.filter((t) => t.goalId === goal.id);
            const linkedDone = linkedTasks.filter((t) => t.completed).length;

            return (
              <article
                key={goal.id}
                className="glass-card flex flex-col justify-between gap-4 p-6"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${pillarBadge(
                          goal.pillar
                        )}`}
                      >
                        {goal.pillar} · {goal.priority}
                      </span>
                      <span className="rounded-full bg-[#F1F1EE] px-2.5 py-1 font-mono text-[10px] text-[#5F5F5F]">
                        {goal.horizon}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-[#111111] tabular-nums">
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        aria-label={`Delete ${goal.title}`}
                        className="rounded-full p-1.5 text-[#7B7B7B] hover:bg-[#FEE2E2]/60 hover:text-[#991B1B]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h2 className="font-display text-2xl font-medium text-[#111111]">
                    {goal.title}
                  </h2>

                  {goal.description && (
                    <p className="text-xs leading-5 text-[#5F5F5F]">
                      {goal.description}
                    </p>
                  )}

                  {goal.deadline && (
                    <p className="font-mono text-xs text-[#B45309]">
                      Target deadline: {formatShortDate(goal.deadline)}
                    </p>
                  )}

                  <ul className="space-y-2 pt-1">
                    {goal.milestones.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => toggleMilestone(goal.id, m.id)}
                          className="flex w-full items-start gap-2.5 rounded-xl bg-[#F1F1EE]/45 px-3 py-2 text-left text-xs transition hover:bg-[#F1F1EE]"
                        >
                          {m.completed ? (
                            <CheckCircle2
                              size={16}
                              className="mt-0.5 shrink-0 text-[#111111]"
                            />
                          ) : (
                            <Circle
                              size={16}
                              className="mt-0.5 shrink-0 text-[#7B7B7B]"
                            />
                          )}
                          <span
                            className={
                              m.completed
                                ? "text-[#7B7B7B] line-through"
                                : "text-[#111111]"
                            }
                          >
                            {m.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newMilestoneByGoal[goal.id] ?? ""}
                      onChange={(e) =>
                        setNewMilestoneByGoal((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addMilestoneToGoal(goal.id);
                        }
                      }}
                      placeholder="Add milestone..."
                      className="flex-1 rounded-xl border border-[#D4D4CE]/60 bg-[#F1F1EE]/70 px-3 py-1.5 text-xs text-[#111111] outline-none focus:border-[#111111]"
                    />
                    <button
                      type="button"
                      onClick={() => addMilestoneToGoal(goal.id)}
                      className="rounded-xl bg-[#E5E5E0] px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#D4D4CE]"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#D4D4CE]/35 pt-3">
                  <div className="flex justify-between font-mono text-[11px] text-[#7B7B7B]">
                    <span>
                      {doneCount}/{goal.milestones.length} milestones
                    </span>
                    <span>
                      Linked tasks: {linkedDone}/{linkedTasks.length}
                    </span>
                  </div>
                  <ProgressBar
                    percent={pct}
                    tone={
                      goal.pillar === "Competitions"
                        ? "tertiary"
                        : goal.pillar === "Programming"
                          ? "secondary"
                          : "primary"
                    }
                  />
                </div>
              </article>
            );
          })}
        </section>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Goal"
      >
        <form onSubmit={handleCreateGoal} className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]">
              Goal Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Crack Google SWE Internship"
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:border-[#111111]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Pillar
              </label>
              <select
                value={pillar}
                onChange={(e) => setPillar(e.target.value as GoalPillar)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-2.5 py-2 text-xs text-[#111111]"
              >
                <option value="Career">Career</option>
                <option value="Programming">Programming</option>
                <option value="Competitions">Competitions</option>
                <option value="Personal">Personal</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as GoalPriority)}
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-2.5 py-2 text-xs text-[#111111]"
              >
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5F5F5F]">
                Horizon
              </label>
              <select
                value={horizon}
                onChange={(e) =>
                  setHorizon(e.target.value as "Long-Term" | "Short-Term")
                }
                className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-2.5 py-2 text-xs text-[#111111]"
              >
                <option value="Long-Term">Long-Term</option>
                <option value="Short-Term">Short-Term</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]">
              Deadline (optional)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 font-mono text-xs text-[#111111]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this matters and definition of success..."
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-xs text-[#111111]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]">
              Milestones (one per line)
            </label>
            <textarea
              rows={3}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder={"Finish 150 core DSA problems\nBuild 3 backend projects"}
              className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] px-3.5 py-2 text-xs text-[#111111]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full bg-[#F1F1EE] px-4 py-2 text-xs font-semibold text-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#111111] px-5 py-2 text-xs font-bold text-[#FFFFFF]"
            >
              Save Goal
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
